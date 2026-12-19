//! Tienda-Cajero: la tienda del barrio funciona como cajero.
//! 1. La clienta pide efectivo o mercado por un monto pequeño: su USDC queda BLOQUEADO.
//! 2. El tendero entrega los pesos (o el mercado).
//! 3. La clienta toca "Recibí" (huella/passkey): el USDC pasa al tendero.
//! Si el tendero rechaza, o no atiende en el plazo, la clienta recupera su USDC.
//! Si el tendero marca "Entregué", se abre un nuevo plazo: sin reclamo de la clienta, el tendero cobra.
//! Si la clienta reclama, la comunidad decide quién recibe el USDC.
#![no_std]
use soroban_sdk::{contract, contracterror, contractimpl, contracttype, symbol_short, token, Address, Env, String};

#[contracterror]
#[derive(Copy, Clone, Debug, Eq, PartialEq)]
#[repr(u32)]
pub enum Error {
    NotInit = 1,
    BadInput = 2,
    NotAllied = 3,
    NoOrder = 4,
    NotOpen = 5,
    TooEarly = 6,
    Entregado = 7,
    TooLate = 8,
}

#[contracttype]
#[derive(Clone, Copy, Debug, Eq, PartialEq)]
pub enum Estado { Abierto, Entregado, Rechazado, Vencido, Disputa }

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct Pedido {
    pub clienta: Address,
    pub tienda: Address,
    pub usdc: i128,      // monto bloqueado (7 decimales)
    pub cop: i128,       // pesos que la tienda entrega (informativo, acordado)
    pub vence: u64,      // timestamp tras el cual la clienta puede recuperar
    pub estado: Estado,
    pub tienda_ok: bool, // el tendero marcó "Entregué"
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct Tienda { pub nombre: String, pub activa: bool }

#[contracttype]
pub enum Key { Admin, Token, Plazo, Count, Tienda(Address), Pedido(u32) }

#[contract]
pub struct TiendaCajero;

fn get_pedido(env: &Env, id: u32) -> Result<Pedido, Error> {
    env.storage().persistent().get(&Key::Pedido(id)).ok_or(Error::NoOrder)
}
fn token_of(env: &Env) -> Result<token::Client<'_>, Error> {
    let t: Address = env.storage().instance().get(&Key::Token).ok_or(Error::NotInit)?;
    Ok(token::Client::new(env, &t))
}
fn cerrar(env: &Env, id: u32, mut p: Pedido, estado: Estado, a: &Address) -> Result<(), Error> {
    token_of(env)?.transfer(&env.current_contract_address(), a, &p.usdc);
    p.estado = estado;
    env.storage().persistent().set(&Key::Pedido(id), &p);
    Ok(())
}

#[contractimpl]
impl TiendaCajero {
    /// admin = líder de la comunidad (aprueba tiendas aliadas); plazo en segundos (p. ej. 900 = 15 min).
    pub fn __constructor(env: Env, admin: Address, token: Address, plazo: u64) {
        env.storage().instance().set(&Key::Admin, &admin);
        env.storage().instance().set(&Key::Token, &token);
        env.storage().instance().set(&Key::Plazo, &plazo);
    }

    /// La comunidad aprueba (o retira) una tienda aliada.
    pub fn aliar_tienda(env: Env, tienda: Address, nombre: String, activa: bool) -> Result<(), Error> {
        let admin: Address = env.storage().instance().get(&Key::Admin).ok_or(Error::NotInit)?;
        admin.require_auth();
        env.storage().persistent().set(&Key::Tienda(tienda.clone()), &Tienda { nombre, activa });
        env.events().publish((symbol_short!("aliada"), tienda), activa);
        Ok(())
    }

    /// La clienta pide `cop` pesos a la tienda; su USDC queda bloqueado.
    pub fn pedir(env: Env, clienta: Address, tienda: Address, usdc: i128, cop: i128) -> Result<u32, Error> {
        clienta.require_auth();
        if usdc <= 0 || cop <= 0 { return Err(Error::BadInput); }
        let t: Option<Tienda> = env.storage().persistent().get(&Key::Tienda(tienda.clone()));
        if !t.map(|t| t.activa).unwrap_or(false) { return Err(Error::NotAllied); }
        token_of(&env)?.transfer(&clienta, &env.current_contract_address(), &usdc);
        let plazo: u64 = env.storage().instance().get(&Key::Plazo).unwrap_or(900);
        let id: u32 = env.storage().instance().get(&Key::Count).unwrap_or(0);
        env.storage().instance().set(&Key::Count, &(id + 1));
        let p = Pedido { clienta: clienta.clone(), tienda, usdc, cop, vence: env.ledger().timestamp() + plazo, estado: Estado::Abierto, tienda_ok: false };
        env.storage().persistent().set(&Key::Pedido(id), &p);
        env.events().publish((symbol_short!("pedido"), id, clienta), (usdc, cop));
        Ok(id)
    }

    /// La clienta confirma que recibió los pesos: el USDC pasa al tendero.
    pub fn recibi(env: Env, id: u32) -> Result<(), Error> {
        let p = get_pedido(&env, id)?;
        p.clienta.require_auth();
        if p.estado != Estado::Abierto { return Err(Error::NotOpen); }
        let tienda = p.tienda.clone();
        cerrar(&env, id, p, Estado::Entregado, &tienda)?;
        env.events().publish((symbol_short!("recibi"), id), tienda);
        Ok(())
    }

    /// El tendero no puede atender (sin efectivo): la clienta recupera todo al instante.
    pub fn rechazar(env: Env, id: u32) -> Result<(), Error> {
        let p = get_pedido(&env, id)?;
        p.tienda.require_auth();
        if p.estado != Estado::Abierto { return Err(Error::NotOpen); }
        let c = p.clienta.clone();
        cerrar(&env, id, p, Estado::Rechazado, &c)?;
        env.events().publish((symbol_short!("rechazo"), id), c);
        Ok(())
    }

    /// El tendero avisa que entregó: ya no hay reembolso automático y empieza un plazo para reclamar.
    pub fn entregue(env: Env, id: u32) -> Result<(), Error> {
        let mut p = get_pedido(&env, id)?;
        p.tienda.require_auth();
        if p.estado != Estado::Abierto { return Err(Error::NotOpen); }
        if p.tienda_ok { return Err(Error::Entregado); }
        if env.ledger().timestamp() >= p.vence { return Err(Error::TooLate); }
        let plazo: u64 = env.storage().instance().get(&Key::Plazo).unwrap_or(900);
        p.tienda_ok = true;
        p.vence = env.ledger().timestamp() + plazo; // la clienta siempre tiene el plazo completo
        env.storage().persistent().set(&Key::Pedido(id), &p);
        env.events().publish((symbol_short!("entrega"), id), p.tienda);
        Ok(())
    }

    /// La clienta no confirmó ni reclamó a tiempo: el tendero que entregó cobra.
    pub fn cobrar(env: Env, id: u32) -> Result<(), Error> {
        let p = get_pedido(&env, id)?;
        p.tienda.require_auth();
        if p.estado != Estado::Abierto || !p.tienda_ok { return Err(Error::NotOpen); }
        if env.ledger().timestamp() < p.vence { return Err(Error::TooEarly); }
        let tienda = p.tienda.clone();
        cerrar(&env, id, p, Estado::Entregado, &tienda)?;
        env.events().publish((symbol_short!("cobro"), id), tienda);
        Ok(())
    }

    /// "Algo salió mal": la clienta reclama dentro del plazo y el saldo queda en pausa.
    pub fn disputar(env: Env, id: u32) -> Result<(), Error> {
        let mut p = get_pedido(&env, id)?;
        p.clienta.require_auth();
        if p.estado != Estado::Abierto || !p.tienda_ok { return Err(Error::NotOpen); }
        if env.ledger().timestamp() >= p.vence { return Err(Error::TooLate); }
        p.estado = Estado::Disputa;
        env.storage().persistent().set(&Key::Pedido(id), &p);
        env.events().publish((symbol_short!("disputa"), id), p.clienta);
        Ok(())
    }

    /// La comunidad (admin) escucha a las dos partes y decide quién recibe el USDC.
    pub fn resolver(env: Env, id: u32, a_tienda: bool) -> Result<(), Error> {
        let admin: Address = env.storage().instance().get(&Key::Admin).ok_or(Error::NotInit)?;
        admin.require_auth();
        let p = get_pedido(&env, id)?;
        if p.estado != Estado::Disputa { return Err(Error::NotOpen); }
        let (estado, destino) = if a_tienda {
            (Estado::Entregado, p.tienda.clone())
        } else {
            (Estado::Rechazado, p.clienta.clone())
        };
        cerrar(&env, id, p, estado, &destino)?;
        env.events().publish((symbol_short!("resuelto"), id), destino);
        Ok(())
    }

    /// La tienda no atendió a tiempo: la clienta recupera su USDC.
    pub fn recuperar(env: Env, id: u32) -> Result<(), Error> {
        let p = get_pedido(&env, id)?;
        p.clienta.require_auth();
        if p.estado != Estado::Abierto { return Err(Error::NotOpen); }
        if p.tienda_ok { return Err(Error::Entregado); }
        if env.ledger().timestamp() < p.vence { return Err(Error::TooEarly); }
        let c = p.clienta.clone();
        cerrar(&env, id, p, Estado::Vencido, &c)?;
        env.events().publish((symbol_short!("vencido"), id), c);
        Ok(())
    }

    pub fn pedido(env: Env, id: u32) -> Result<Pedido, Error> { get_pedido(&env, id) }
    pub fn tienda(env: Env, tienda: Address) -> Option<Tienda> { env.storage().persistent().get(&Key::Tienda(tienda)) }
}

#[cfg(test)]
mod test;
