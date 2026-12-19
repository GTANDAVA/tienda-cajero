# Tienda-Cajero

**Tu plata de TuCOP, en efectivo o en mercado, en la tienda de tu barrio. Desde $2.000, en minutos.**

## El problema
Doña Marta tiene COPm en su billetera TuCOP (red Celo). Hoy necesita $5.000 para mercar.
Con la rampa actual:
- el retiro mínimo es de **$6.000**,
- y el dinero llega en **24 horas**.
Resultado: con montos pequeños, Doña Marta no puede usar su plata cuando la necesita.

## La solución
1. **Llevar la plata a Stellar**: COPm (Celo) → USDC con Uniswap → puente → USDC en Stellar.
2. **Pedir en una tienda aliada**: efectivo o mercado, desde $2.000. El saldo queda **guardado** en un contrato Stellar.
3. El tendero entrega los billetes o el mercado.
4. Doña Marta toca **"Recibí"** con su huella: el tendero cobra al instante.
5. Si la tienda no puede atender o nadie confirma en 15 minutos, **el dinero vuelve solo** a Doña Marta.
6. El tendero cambia sus USDC a pesos cuando quiera (anclas en Stellar, Nequi, Bre-B).

## Por qué genera confianza
- Solo tiendas **aprobadas por la comunidad**.
- Saldo siempre **en pesos**, sin palabras raras.
- Nadie guarda su plata: la guarda el contrato.

## Tecnología
- Contrato inteligente Soroban (Rust), Stellar testnet. USDC de prueba.
- En la demo, el paso Celo → Stellar es simulado. Solo datos ficticios.

## Licencia
MIT
