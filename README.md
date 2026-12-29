# Mano a Mano

> 🏆 **1.er lugar, Track 1 (Liquidez)**, Stellar Builder Day Medellín | BAF x Stellar, diciembre 2026.
> El jurado: «Resuelve de frente el dolor de liquidez.»

## Para el jurado (2 minutos)
**▶ [Ver el video de la demo (1:26)](https://youtu.be/zFk9ER4MYlQ)**, con voz y subtítulos en español.

1. Abra **https://mano-a-mano-six.vercel.app** en el celular o el computador. No necesita instalar nada.
2. En **TuCOP**, elija un monto, mire cuánto le llegaría y toque **Traer mi plata**.
3. En **Billetes**, toque **Retirar**: en esta versión es una simulación.
4. En **Usar**, active su huella y pague: es un pago de verdad en la red de prueba, con XLM sin valor. Sin lector de huella, la página lo simula.
5. Vea los pagos que ya hicimos en la red de prueba de Stellar:
   - [Retiro en MoneyGram, referencia 76717094](https://stellar.expert/explorer/testnet/tx/334c9ac68c0b068ece58b856f8861b691e9df2f539d6cfdc06cabe7d1cce6d4c)
   - [Retiro en MoneyGram, referencia 86961883](https://stellar.expert/explorer/testnet/tx/1393b4bf9c24cf5b26542cccb714cda21c1493ee83c18832043e19bc671bd464)
   - [Transferencia al banco de prueba](https://stellar.expert/explorer/testnet/tx/fe0d6ba695f99868958725cd051e0789078f30d2f62acada5aa052e07285e276)
   - [Envío a la cuenta de demostración tipo Decaf](https://stellar.expert/explorer/testnet/tx/5ac8401719f5d22211627ae25d95a0f903eee212526713f6d1c5d66cd1100261)

**Ya pasó dos veces con plata de verdad, el 20/12/2026:**
- **Con Jumper, en 10 segundos:** salieron 4.393 pesos digitales (COPm) de TuCOP y llegaron 1,27 USDC a Varial. [Salida en Celo](https://celoscan.io/tx/0x84e7774daa078b6fdb6d9dac8eb1694d866cff6cae49042731e3fc386779f1bc) · [Llegada en Stellar](https://stellar.expert/explorer/public/tx/ce25178a9bf88ec10fa8132905da3f3e52b84d8b755e472a359e54d6b5a701d2)
- **Con Layerswap, en 17 segundos:** salió 1 USDC y llegaron 0,967 USDC. [Salida en Celo](https://celoscan.io/tx/0xdba39fb2df5827fbbbd481e2faf725e2386bee49085baa26b9c6d2819e790d4f) · [Llegada en Stellar](https://stellar.expert/explorer/public/tx/16f569226341a708479ad9fe75283e077860882a399370d036eaeaba63def165)

[Cómo se hizo](#envío-real-de-tucop-a-varial).

Hecho durante el evento con ayuda de un asistente de IA. El recorrido del jurado usa testnet y datos de prueba. La única parte con plata de verdad es la pantalla `#real`, opcional y con montos mínimos.

**Su plata de TuCOP, en billetes. Sin palabras raras y sin buscar la mejor ruta.**

*In short: digital Colombian pesos on Celo (COPm) become cash through Stellar. An invisible route finder compares live prices, and MoneyGram pays out the cash. The withdrawal runs on Stellar testnet with MoneyGram's test environment; the Celo leg is simulated with real prices. We also moved real COPm from TuCOP to USDC in a Stellar wallet through Jumper, in 10 seconds.*

## ¿Por qué Mano a Mano?
- La plata sale del celular y llega a la mano de Doña Marta, en pesos.
- El proyecto empezó como Tienda-Cajero, con la tienda del barrio como cajero.
- Hoy la salida principal es MoneyGram. El contrato de la tienda sigue en testnet con su nombre de origen.

## El problema
Doña Marta tiene su plata en TuCOP (COPm, red Celo) y necesita billetes para mercar.
- Según el organizador del evento, con la rampa actual una orden puede tardar **hasta 24 horas**.
- Según la misma fuente, el retiro mínimo es de **$6.000**.
- Las rutas para cambiar su plata existen, pero están en otras redes y en otro idioma.

## La solución
`TuCOP (COPm) → buscador de rutas → USDC en Stellar → billetes, banco o Decaf`

1. Doña Marta elige cuánto quiere y ve **cuánto le llegaría, en pesos**.
2. Toca **Traer mi plata**: la página escoge la ruta que más le deja.
3. Toca **Retirar en MoneyGram** y recibe un número de referencia.
4. Con el número y su documento, recoge los billetes en un punto MoneyGram de Colombia.

## El video, paso a paso
| Minuto | Qué se ve | ¿Real o simulado? |
|---|---|---|
| [0:00](https://youtu.be/zFk9ER4MYlQ) | El problema de Doña Marta | Personaje inventado |
| [0:14](https://youtu.be/zFk9ER4MYlQ?t=14) | La idea: del celular a la mano | Precio en vivo |
| [0:28](https://youtu.be/zFk9ER4MYlQ?t=28) | Comparar rutas y **Traer mi plata** | Precios reales, viaje simulado |
| [0:44](https://youtu.be/zFk9ER4MYlQ?t=44) | Retirar en MoneyGram y ver el pago en Stellar | Capturas del retiro de prueba 86961883 |
| [1:00](https://youtu.be/zFk9ER4MYlQ?t=60) | Pagar con la huella y abrir Decaf | Pago real en testnet con un lector de huella virtual; Decaf simulado |
| [1:10](https://youtu.be/zFk9ER4MYlQ?t=70) | Lo que sigue y los enlaces | |

La espera del pago con huella está acelerada, y el video lo indica. La voz fue generada con IA.

## ¿Qué funciona hoy?
| Parte | Estado |
|---|---|
| Precios de las rutas | ✅ Reales, consultados en vivo |
| Viaje de Celo a Stellar | 🟡 Simulado en **Traer mi plata** |
| Envío real de TuCOP a Varial, a mano por un puente | ✅ Hecho una vez con 1 USDC |
| TuCOP → Varial con Jumper (WalletConnect) | ✅ Hecho una vez con 4.393 COPm; la página prepara el enlace |
| Pago de USDC en Stellar | ✅ Real en testnet, con USDC de prueba |
| Retiro en MoneyGram | ✅ Ambiente de prueba: da una referencia, no billetes |
| Transferencia a un banco | ✅ Real en testnet, con el ancla de prueba de Stellar; el banco es ficticio |
| Enviar a mi Decaf | ✅ Pago real en testnet, hacia una cuenta de demostración |
| Tarjeta Visa virtual y retiro a Nequi | 🟡 Simulados: muestran cómo sería |
| Salida por la tienda del barrio | ✅ Contrato en testnet, fuera del menú |

**Dos retiros de prueba hechos el 19/12/2026**, cada uno de 5,77 USDC → $10.656:
- Referencia 76717094: [ver el pago](https://stellar.expert/explorer/testnet/tx/334c9ac68c0b068ece58b856f8861b691e9df2f539d6cfdc06cabe7d1cce6d4c)
- Referencia 86961883: [ver el pago](https://stellar.expert/explorer/testnet/tx/1393b4bf9c24cf5b26542cccb714cda21c1493ee83c18832043e19bc671bd464)

**Dos envíos de prueba del mismo día**, cada uno de 1,16 USDC ($4.000) y con una sola firma:
- Al banco de prueba, que lo marcó como completado: [ver el pago](https://stellar.expert/explorer/testnet/tx/fe0d6ba695f99868958725cd051e0789078f30d2f62acada5aa052e07285e276)
- A la cuenta de demostración tipo Decaf: [ver el pago](https://stellar.expert/explorer/testnet/tx/5ac8401719f5d22211627ae25d95a0f903eee212526713f6d1c5d66cd1100261)

## ¿En qué moneda recibe la plata?
Doña Marta siempre ve pesos. El dólar digital (USDC) es como el camión: lleva el valor de un lado al otro.

| Salida | En la vida real | En esta demo |
|---|---|---|
| MoneyGram | Pesos colombianos, en billetes | Pesos calculados por el ambiente de prueba, sin billetes |
| A mi banco | Pesos en su cuenta, con un aliado colombiano | Dólares ficticios del banco de prueba |
| A mi Decaf | USDC guardados en la billetera | USDC de prueba, mostrados en pesos |
| Tarjeta Visa | Paga en pesos y descuenta de sus USDC | Simulado |
| Nequi desde Decaf | Pesos, desde 10 USDC | Simulado |

## Hipótesis y límites
Lo que suponemos para esta demo, y lo que falta comprobar:

| Hipótesis | Límite |
|---|---|
| La rampa actual tarda hasta 24 horas y pide mínimo $6.000 | Dato del organizador del evento; no lo medimos |
| TuCOP deja enviar por un puente a Stellar | Comprobado dos veces, con montos pequeños y desde una sola billetera |
| El precio que se muestra es el que se paga | Es una cotización de ese minuto y puede cambiar antes de firmar |
| El viaje tarda cerca de 1 minuto | Es el tiempo que anuncia LI.FI. Nuestros dos envíos reales tardaron 10 y 17 segundos, sin contar las firmas |
| 1 USDC vale 1 dólar, al precio del día | El precio se actualiza una vez al día; MoneyGram y los bancos usan el suyo |
| MoneyGram cobra 3 USDC | Es la tarifa de su ambiente de prueba; la real está por confirmar |
| Un aliado entrega pesos en el banco | Falta elegirlo y firmar un acuerdo; el banco de prueba cobró cerca de 10 % |
| Decaf recibe USDC en Stellar | Lo dice su ayuda; no hay conexión con ellos |
| Ella puede mostrar un documento | MoneyGram y Decaf lo piden; sin documento no hay retiro |

- **Montos pequeños**: los 3 USDC de prueba son cerca de la mitad de $20.000 y 17 % de $60.000. Para esos montos está la tienda del barrio: el contrato guarda la plata desde $2.000 y le paga al tendero cuando ella dice "Recibí".
- **A veces sale una sola ruta, de unos 20 minutos**: LI.FI permite 75 cotizaciones cada 2 horas por conexión a internet, y cada búsqueda usa hasta 3. Si se acaban, la ruta de 1 minuto y las que pasan por Base no dan precio. Queda la de USDT0, y la página lo avisa. Los 20 minutos son una estimación nuestra, no una medición. Una versión real usaría una clave de LI.FI con más cupo.
- **Montos muy grandes**: hay poca liquidez de COPm. Cambiar 500.000 COPm cuesta cerca de 1,3 %; cambiar 5 millones, cerca de 28 %.
- **El dólar sube y baja**: si la plata se queda en USDC, su valor en pesos cambia. Por eso la idea es usarla pronto.
- **Firma**: en la demo firma Varial, y la billetera de la mamá vive en el navegador. Sirve solo para la red de prueba.
- **Antes de usar plata real**: acuerdos con los aliados, revisión legal y de seguridad, y una prueba con la comunidad.

## Por qué genera confianza
- El saldo siempre está **en pesos**, y la tarifa se ve antes de aceptar.
- Si una ruta falla, la página usa otra.
- En la tienda, nadie guarda su plata: la guarda el contrato.

## El buscador de rutas
Doña Marta solo ve **"Le llegarían $X"**. Por dentro, la página pide precio a varias rutas al mismo tiempo:

| Paso | Opciones que compara |
|---|---|
| **Todo en una operación** (principal) | LI.FI, el motor de Jumper: COPm → USDT → puente → USDC en Stellar |
| Respaldo: cambiar COPm | Uniswap V4 (a toda hora) o Mento (cierra el fin de semana) |
| Respaldo: llegar a Stellar | USDC por Base (rápida) o USDT0 por Arbitrum (tarifa casi fija) |

- Gana la ruta que más pesos deja. Si la diferencia es menor de 1 %, gana la más rápida: casi siempre LI.FI.
- Si un servicio falla, siguen las demás rutas.
- El precio del dólar viene de una [base libre](https://github.com/fawazahmed0/exchange-api) que se actualiza cada día.
- **Los precios son reales; en "Traer mi plata" el viaje es simulado.** El puente de verdad se abre desde [`#real`](#envío-real-de-tucop-a-varial).
- ¿Por qué USDC? Es la moneda que reciben las salidas a pesos en Stellar que revisamos, como MoneyGram y Abroad (Bre-B).

Código: [`cambio.ts`](web/src/cambio.ts), [`puentes.ts`](web/src/puentes.ts), [`rutas.ts`](web/src/rutas.ts).

## Envío real, de TuCOP a Varial
`TuCOP (Celo) → puente → Varial (Stellar)`

**Lo que ya hicimos, el 20/12/2026, en las redes públicas:**

| | Con Jumper | Con Layerswap, a mano |
|---|---|---|
| Salió de TuCOP (Celo) | 4.393,56 COPm, a las 11:54:43 | 1 USDC, a las 10:39:15 |
| Llegó a Varial (Stellar) | 1,272635 USDC, a las 11:54:53 | 0,967 USDC, a las 10:39:32 |
| Tiempo entre las dos redes | **10 segundos** | **17 segundos** |
| Transacción de salida | [`0x84e7774d…79f1bc`](https://celoscan.io/tx/0x84e7774daa078b6fdb6d9dac8eb1694d866cff6cae49042731e3fc386779f1bc) | [`0xdba39fb2…790d4f`](https://celoscan.io/tx/0xdba39fb2df5827fbbbd481e2faf725e2386bee49085baa26b9c6d2819e790d4f) |
| Transacción de llegada | [`ce25178a…a701d2`](https://stellar.expert/explorer/public/tx/ce25178a9bf88ec10fa8132905da3f3e52b84d8b755e472a359e54d6b5a701d2) | [`16f56922…def165`](https://stellar.expert/explorer/public/tx/16f569226341a708479ad9fe75283e077860882a399370d036eaeaba63def165) |

- Horas de Colombia. El tiempo no cuenta las firmas en el celular.
- Para Layerswap, primero se cambiaron 8.000 COPm por 2,37 USDC dentro de TuCOP.
- Jumper calculó un impacto de precio de cerca de 3 % para ese monto tan pequeño.
- Son dos envíos: no son un promedio ni una garantía.

**En la página** (`#real`, enlace arriba en **TuCOP**), la solución en tres pasos:
1. **Conecte su TuCOP** con WalletConnect, dentro de Jumper.
2. **¿A qué Varial llega?** La página revisa que la cuenta exista y que acepte USDC.
3. **El puente**: COPm (Celo) → USDC (Stellar). El botón abre Jumper con un enlace que lleva la moneda, el monto y la cuenta de llegada.

| Qué comprobamos | Estado |
|---|---|
| TuCOP se conecta a Jumper con WalletConnect y muestra la solicitud de firma | ✅ Visto en el celular |
| Jumper cotiza COPm → USDC hacia una cuenta de Varial | ✅ Visto en pantalla |
| El viaje completo con Jumper, de COPm a USDC en Varial | ✅ Hecho, en la tabla de arriba |
| El viaje completo con Layerswap, a mano | ✅ Hecho, en la tabla de arriba |

Los montos son pequeños ($4.000 u $8.000) y quien firma es la persona, en TuCOP: la página nunca ve sus claves.

**Otra opción, ya probada: Layerswap, sin conectar la billetera.** Es el camino del envío real de la tabla:
1. En TuCOP, cambie pesos (COPm) a dólares (USDC).
2. Abra [Layerswap con la ruta ya escrita](https://layerswap.io/app?from=CELO_MAINNET&fromAsset=USDC&to=STELLAR_MAINNET&toAsset=USDC&amount=1&depositMethod=deposit_address) y pegue su dirección de Varial.
3. Layerswap entrega una dirección que empieza por `0x`.
4. En TuCOP, toque **Enviar** y mande a esa dirección la moneda, la red y el monto que pide la página.
5. Los USDC llegan a Varial.

| | Jumper | Layerswap |
|---|---|---|
| Conectar TuCOP | Sí, con WalletConnect | No |
| Qué sale de TuCOP | Pesos (COPm) | Dólares (USDC), después de un cambio en TuCOP |
| Firmas en TuCOP | Permiso y envío | Cambio y envío |
| Prueba real hasta Varial | ✅ 4.393 COPm → 1,27 USDC en 10 segundos | ✅ 1 USDC → 0,967 USDC en 17 segundos |

**Opcional:** con `VITE_WALLETCONNECT`, un identificador público de [Reown](https://dashboard.reown.com), los tres pasos se hacen sin salir de la página, con LI.FI, el motor de Jumper. El permiso es por el monto exacto, la respuesta del puente se revisa antes de firmar y, si TuCOP no confirma, la pantalla no ofrece repetir. Solo lo probamos con una billetera simulada.

Código: [`wallet-connect.ts`](web/src/wallet-connect.ts), [`envio-real.ts`](web/src/envio-real.ts), [`real.ts`](web/src/real.ts).

## La salida: billetes en MoneyGram
En pantalla, Doña Marta sigue dos pasos: **Traer mi plata** y **Retirar en MoneyGram**.

- Con una clave de prueba, se abre la ventana de prueba de MoneyGram.
- La página crea una billetera de prueba para la mamá. Varial la llena con **una sola firma**, y esa billetera paga a MoneyGram en Stellar testnet.
- Si el retiro queda a medias, la plata de prueba sigue en esa billetera y el siguiente intento la usa.
- Sin la clave, o con `?demo`, la pantalla muestra una simulación.
- El número que entrega es de práctica: **no sirve en un punto real**.
- La salida por la tienda sigue en la página: `#mama` y `#tendero`.
- Esta conexión adapta código anterior del mismo autor.

Para probarla, agregue a `web/.env.local` la clave de prueba que entrega MoneyGram. Se queda en el servidor; nunca llega al navegador ni al repositorio:
```
MONEYGRAM_SK=
```
En Vercel, la misma variable va en **Settings → Environment Variables**. Quien abre la página sin Varial ve la simulación.

## Usar la plata sin sacar billetes
**A mi banco** usa el [ancla de prueba oficial de Stellar](https://testanchor.stellar.org/.well-known/stellar.toml), con los estándares SEP-10 y SEP-24. **Funciona solo con la firma de Varial, también en el sitio en internet.** Con la huella, el pago va en XLM de prueba, sin la ventana del banco.
1. Varial firma una vez y llena una billetera de prueba.
2. Se abre la ventana del banco de prueba. La página muestra qué dato va en cada casilla.
3. La página revisa el monto, la moneda y el número de control, y paga en Stellar testnet.

El banco y la cuenta son inventados: no llega plata a nadie. Para una salida real en pesos se necesita un ancla colombiana.

**A mi Decaf** paga con una sola firma de Varial a una cuenta de demostración que hace de alcancía:
- La cuenta la crea la página. **No pertenece a Decaf.**
- La tarjeta Visa virtual y "Retirar a Nequi" son simulados. Esta página no está conectada con Decaf, Visa ni Nequi.
- El mínimo de 10 USDC para Nequi viene de la [ayuda de Decaf](https://intercom.help/decaf/en/articles/11180732-withdrawals-in-colombia).

**Con la huella (sitio en internet).** Quien abre la página en un aparato con huella firma el pago con una passkey, sin extensión. En el computador también puede **firmar con Varial**:
- La cuenta es un contrato inteligente en testnet. Una cuenta de prueba del navegador paga el costo de la red.
- El pago va en XLM de prueba a una cuenta de demostración: $1.000 se muestran como 1 XLM. Es un ejemplo, no un precio.
- Con la huella, el banco y Decaf son simulados; con Varial, el banco abre el formulario SEP-24. Código: [`pago-huella.ts`](web/src/pago-huella.ts).

**En gris, lo que Decaf ofrece en su app.** Son botones marcados "simulado": la página los muestra como posibilidad y no los tiene conectados.

| Servicio | Fuente |
|---|---|
| Enviar a un usuario Decaf | [App Store](https://apps.apple.com/us/app/decaf-wallet/id1616564038): se busca por nombre de usuario |
| Ahorrar con rendimiento | [Invertir](https://intercom.help/decaf/en/articles/11088079-crypto-invest): pasa por Lulo y tiene riesgo de perder la plata |
| Recibir dólares (cuenta USD) | [Recibir desde EE. UU.](https://intercom.help/decaf/en/articles/9946937-how-to-receive-a-usd-transfer-from-another-person): también para quien no vive allá, con límites |
| Pagar en comercios Decaf | [Caso de Stellar](https://stellar.org/case-studies/decaf): los comercios pueden recibir pagos. No comprobamos cuáles hay en Medellín |

La tarjeta Visa dice "próximamente", como en su ficha de la App Store. Su [ayuda](https://intercom.help/decaf/en/articles/12152819-card-faq) ya explica cómo activarla: falta confirmarlo con Decaf.

`VITE_RESERVA_USDC` guarda en Varial los USDC de prueba del retiro en MoneyGram: si un envío los toca, la página no pide la firma.

Código: [`ancla.ts`](web/src/ancla.ts), [`pagar.ts`](web/src/pagar.ts).

## Tecnología
- Contrato inteligente Soroban (Rust), Stellar testnet. USDC de prueba.
- En la demo, el paso Celo → Stellar es simulado, con precios reales y datos ficticios. La excepción es `#real`.

## Desplegado en testnet
| Qué | Dirección |
|---|---|
| Contrato de la tienda (Tienda-Cajero) | [`CBGV7TLLCNIUOC7D6CHQBH6IRFOC2DJRLX4QBQPFVXA7WARHYYQHMZDJ`](https://stellar.expert/explorer/testnet/contract/CBGV7TLLCNIUOC7D6CHQBH6IRFOC2DJRLX4QBQPFVXA7WARHYYQHMZDJ) |
| USDC de prueba (sin valor) | [`CA6BZOXD4WRVTAZL44AMAKUP2MMWW75PXWMUGWBHXAGLH37OSTCIWIG7`](https://stellar.expert/explorer/testnet/contract/CA6BZOXD4WRVTAZL44AMAKUP2MMWW75PXWMUGWBHXAGLH37OSTCIWIG7) |
| Comunidad: aprueba tiendas y resuelve reclamos | [`GDAXSCBYZMDQUVXUFCAJLAIU23GGGD6HGTP7FNDWH5KITZ5T4Q6MAP4M`](https://stellar.expert/explorer/testnet/account/GDAXSCBYZMDQUVXUFCAJLAIU23GGGD6HGTP7FNDWH5KITZ5T4Q6MAP4M) |
| Tienda Doña Rosa (ficticia) | [`GALKJONJHE4YKTPIVCXKJYCGURX5CGCKXXAMBI6OO5I2KWDVLHIM2B66`](https://stellar.expert/explorer/testnet/account/GALKJONJHE4YKTPIVCXKJYCGURX5CGCKXXAMBI6OO5I2KWDVLHIM2B66) |

- Despliegue: [ver transacción](https://stellar.expert/explorer/testnet/tx/842e4387d256170df8b76888d944547a8a08b550c493cfa3f9b8a52d8bc77145)
- Tienda aprobada: [ver transacción](https://stellar.expert/explorer/testnet/tx/119042c8b5bf2fd2dfa46bfceddb95a419293be322a53ddf5aff2a55a8a60c4a)
- Plazo para atender y para reclamar: 15 minutos.

## Probar la página
```
cd web
npm install
npm run dev
```
Sin configuración funciona como demostración, con datos ficticios. Para usar el contrato, copie `.env.example` a `.env.local` con estas direcciones:
```
VITE_CONTRATO=CBGV7TLLCNIUOC7D6CHQBH6IRFOC2DJRLX4QBQPFVXA7WARHYYQHMZDJ
VITE_TOKEN=CA6BZOXD4WRVTAZL44AMAKUP2MMWW75PXWMUGWBHXAGLH37OSTCIWIG7
VITE_TIENDA=GALKJONJHE4YKTPIVCXKJYCGURX5CGCKXXAMBI6OO5I2KWDVLHIM2B66
```

## Pruebas del contrato
```
cargo test
```

## Licencia
MIT
