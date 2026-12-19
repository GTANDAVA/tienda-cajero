# Tienda-Cajero

**Tu plata de TuCOP, en efectivo o en mercado, en la tienda de tu barrio. Desde $2.000, en minutos.**

## El problema
Doña Marta tiene COPm en su billetera TuCOP (red Celo). Hoy necesita $5.000 para mercar.
Con la rampa actual:
- el retiro mínimo es de **$6.000**,
- y el dinero llega en **24 horas**.
Resultado: con montos pequeños, Doña Marta no puede usar su plata cuando la necesita.

## La solución
1. **Llevar la plata a Stellar**: COPm (Celo) → dólares digitales → puente → USDC en Stellar. Un buscador invisible elige la ruta que más le deja.
2. **Pedir en una tienda aliada**: efectivo o mercado, desde $2.000. El saldo queda **guardado** en un contrato Stellar.
3. El tendero entrega los billetes o el mercado.
4. Doña Marta toca **"Recibí"** con su huella: el tendero cobra al instante.
5. Si la tienda no puede atender, o no atiende en 15 minutos, Doña Marta **recupera su plata** con un toque.
6. Si el tendero marca **"Entregué"** y ella no responde en 15 minutos, él cobra. Si ella reclama, **decide la comunidad**.
7. El tendero cambia sus USDC a pesos cuando quiera (anclas en Stellar, Nequi, Bre-B).

## Por qué genera confianza
- Solo tiendas **aprobadas por la comunidad**.
- Saldo siempre **en pesos**, sin palabras raras.
- Nadie guarda su plata: la guarda el contrato.

## El buscador de rutas
Doña Marta solo ve **"Le llegarían $X"**. Por dentro, la página pide precio a varias rutas al mismo tiempo:

| Paso | Opciones que compara |
|---|---|
| Cambiar COPm | Uniswap V4 (a toda hora) o Mento (cierra el fin de semana) |
| Llegar a Stellar | USDC por Base (rápida) o USDT0 por Arbitrum (tarifa casi fija) |

- Gana la ruta que más pesos deja. Si dos pagan casi igual, gana la más rápida.
- Si un servicio falla, siguen las demás rutas.
- **Los precios son reales; el viaje de la plata es simulado.** La página no firma ni envía nada en esas redes.
- ¿Por qué USDC? Es la moneda que reciben las salidas a pesos en Stellar que revisamos, como MoneyGram y Abroad (Bre-B).

Código: [`cambio.ts`](web/src/cambio.ts), [`puentes.ts`](web/src/puentes.ts), [`rutas.ts`](web/src/rutas.ts).

## La salida: billetes en MoneyGram
En pantalla, Doña Marta sigue dos pasos: **Traer mi plata** y **Retirar en MoneyGram**.

- Con una clave de prueba, se abre el guichet de prueba de MoneyGram.
- La página crea una billetera de prueba para la mamá. Varial la llena con **una sola firma**, y esa billetera paga a MoneyGram en Stellar testnet.
- Si el retiro queda a medias, la plata de prueba sigue en esa billetera y el siguiente intento la usa.
- Sin la clave, o con `?demo`, la pantalla muestra una simulación.
- El número que entrega es de práctica: **no sirve en un punto real**.
- **Prueba hecha el 19/12/2026**: 5,77 USDC de prueba → $10.656 listos para retirar, con número de referencia. [Ver el pago en testnet](https://stellar.expert/explorer/testnet/tx/334c9ac68c0b068ece58b856f8861b691e9df2f539d6cfdc06cabe7d1cce6d4c).
- **Límite honesto**: MoneyGram recibe desde 1 USDC, y en su ambiente de prueba cobra 3 USDC por retiro: cerca de la mitad de $20.000, pero 17 % de $60.000. Para montos pequeños conviene la tienda del barrio.
- La salida por la tienda sigue en el contrato y en la página (`#mama` y `#tendero`), fuera del menú.
- Esta conexión adapta código anterior del mismo autor.

Para probarla, agregue a `web/.env.local` la clave de prueba que entrega MoneyGram. Se queda en el servidor local; nunca llega al navegador ni al repositorio:
```
MONEYGRAM_SK=
```

## Tecnología
- Contrato inteligente Soroban (Rust), Stellar testnet. USDC de prueba.
- En la demo, el paso Celo → Stellar es simulado, con precios reales. Solo datos ficticios.

## Desplegado en testnet
| Qué | Dirección |
|---|---|
| Contrato Tienda-Cajero | [`CBGV7TLLCNIUOC7D6CHQBH6IRFOC2DJRLX4QBQPFVXA7WARHYYQHMZDJ`](https://stellar.expert/explorer/testnet/contract/CBGV7TLLCNIUOC7D6CHQBH6IRFOC2DJRLX4QBQPFVXA7WARHYYQHMZDJ) |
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
