extern crate std;
use super::*;
use soroban_sdk::testutils::{Address as _, Ledger};
use soroban_sdk::token::{StellarAssetClient, TokenClient};

struct T<'a> { env: Env, c: TiendaCajeroClient<'a>, usdc: TokenClient<'a>, mama: Address, tienda: Address }

fn setup<'a>() -> T<'a> {
    let env = Env::default();
    env.mock_all_auths();
    let sac = env.register_stellar_asset_contract_v2(Address::generate(&env));
    let usdc = TokenClient::new(&env, &sac.address());
    let admin = Address::generate(&env);
    let mama = Address::generate(&env);
    let tienda = Address::generate(&env);
    StellarAssetClient::new(&env, &sac.address()).mint(&mama, &100_000_000); // 10 USDC
    let c = TiendaCajeroClient::new(&env, &env.register(TiendaCajero, (admin, sac.address(), 900u64)));
    c.aliar_tienda(&tienda, &String::from_str(&env, "Tienda Doña Rosa"), &true);
    T { env, c, usdc, mama, tienda }
}

#[test]
fn pedir_bloquea_y_recibi_paga_al_tendero() {
    let t = setup();
    let id = t.c.pedir(&t.mama, &t.tienda, &25_000_000, &10_000); // 2.5 USDC ≈ $10.000
    assert_eq!(t.usdc.balance(&t.c.address), 25_000_000);
    t.c.recibi(&id);
    assert_eq!(t.usdc.balance(&t.tienda), 25_000_000);
    assert_eq!(t.c.pedido(&id).estado, Estado::Entregado);
    assert_eq!(t.c.try_recibi(&id), Err(Ok(Error::NotOpen)));
}

#[test]
fn tienda_no_aliada_rechazada() {
    let t = setup();
    let otra = Address::generate(&t.env);
    assert_eq!(t.c.try_pedir(&t.mama, &otra, &1, &1), Err(Ok(Error::NotAllied)));
}

#[test]
fn rechazo_devuelve_todo() {
    let t = setup();
    let id = t.c.pedir(&t.mama, &t.tienda, &25_000_000, &10_000);
    t.c.rechazar(&id);
    assert_eq!(t.usdc.balance(&t.mama), 100_000_000);
}

#[test]
fn vencido_la_clienta_recupera() {
    let t = setup();
    let id = t.c.pedir(&t.mama, &t.tienda, &25_000_000, &10_000);
    assert_eq!(t.c.try_recuperar(&id), Err(Ok(Error::TooEarly)));
    t.env.ledger().with_mut(|l| l.timestamp = 900);
    t.c.recuperar(&id);
    assert_eq!(t.usdc.balance(&t.mama), 100_000_000);
    assert_eq!(t.c.pedido(&id).estado, Estado::Vencido);
}

#[test]
fn tras_entregue_la_clienta_no_recupera_y_la_tienda_cobra() {
    let t = setup();
    let id = t.c.pedir(&t.mama, &t.tienda, &25_000_000, &10_000);
    assert_eq!(t.c.try_cobrar(&id), Err(Ok(Error::NotOpen))); // aún no marcó "Entregué"
    t.env.ledger().with_mut(|l| l.timestamp = 899);
    t.c.entregue(&id);
    t.env.ledger().with_mut(|l| l.timestamp = 900);
    assert_eq!(t.c.try_recuperar(&id), Err(Ok(Error::Entregado)));
    assert_eq!(t.c.try_cobrar(&id), Err(Ok(Error::TooEarly))); // plazo completo desde "Entregué"
    t.env.ledger().with_mut(|l| l.timestamp = 1_799);
    t.c.cobrar(&id);
    assert_eq!(t.usdc.balance(&t.tienda), 25_000_000);
    assert_eq!(t.c.pedido(&id).estado, Estado::Entregado);
    assert_eq!(t.c.try_cobrar(&id), Err(Ok(Error::NotOpen)));
}

#[test]
fn entregue_fuera_de_plazo_no_bloquea_el_reembolso() {
    let t = setup();
    let id = t.c.pedir(&t.mama, &t.tienda, &25_000_000, &10_000);
    t.env.ledger().with_mut(|l| l.timestamp = 900);
    assert_eq!(t.c.try_entregue(&id), Err(Ok(Error::TooLate)));
    t.c.recuperar(&id);
    assert_eq!(t.usdc.balance(&t.mama), 100_000_000);
}

#[test]
fn comunidad_resuelve_la_disputa_para_cada_parte() {
    let t = setup();
    let a = t.c.pedir(&t.mama, &t.tienda, &25_000_000, &10_000);
    let b = t.c.pedir(&t.mama, &t.tienda, &15_000_000, &6_000);
    assert_eq!(t.c.try_disputar(&a), Err(Ok(Error::NotOpen))); // la tienda aún no marcó "Entregué"
    for id in [a, b] {
        t.c.entregue(&id);
        assert_eq!(t.c.try_resolver(&id, &true), Err(Ok(Error::NotOpen)));
        t.c.disputar(&id);
    }
    t.env.ledger().with_mut(|l| l.timestamp = 900);
    assert_eq!(t.c.try_cobrar(&a), Err(Ok(Error::NotOpen))); // en disputa no se cobra
    t.c.resolver(&a, &true);
    t.c.resolver(&b, &false);
    assert_eq!(t.usdc.balance(&t.tienda), 25_000_000);
    assert_eq!(t.usdc.balance(&t.mama), 75_000_000);
    assert_eq!(t.usdc.balance(&t.c.address), 0);
    assert_eq!(t.c.try_resolver(&a, &false), Err(Ok(Error::NotOpen)));
}

#[test]
fn disputa_fuera_de_plazo_rechazada() {
    let t = setup();
    let id = t.c.pedir(&t.mama, &t.tienda, &25_000_000, &10_000);
    t.c.entregue(&id);
    t.env.ledger().with_mut(|l| l.timestamp = 900);
    assert_eq!(t.c.try_disputar(&id), Err(Ok(Error::TooLate)));
}

#[test]
fn cada_accion_exige_la_firma_correcta() {
    let t = setup();
    let id = t.c.pedir(&t.mama, &t.tienda, &25_000_000, &10_000);
    t.c.entregue(&id);
    assert_eq!(t.env.auths()[0].0, t.tienda);
    t.c.disputar(&id);
    assert_eq!(t.env.auths()[0].0, t.mama);
    t.env.set_auths(&[]); // sin firmas, nadie decide
    assert!(t.c.try_resolver(&id, &true).is_err());
    assert_eq!(t.c.pedido(&id).estado, Estado::Disputa);
}
