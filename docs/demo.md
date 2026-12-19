# Guion de la demo (3 minutos)

## 1. El problema (30 s)
"Doña Marta tiene su plata en el celular. Hoy necesita $5.000 para mercar.
Pero el retiro mínimo es de $6.000 y la plata llega en 24 horas.
Tiene plata, y no la puede usar."

## 2. La idea (20 s)
"¿Y si la tienda de su barrio fuera su cajero?
Pide desde $2.000 y la recibe en minutos, en efectivo o en mercado."

## 3. En vivo (80 s)
1. **TuCOP**: elige $20.000 y muestra "Le llegarían…".
   "Ella ve un solo número. La página buscó la mejor ruta, con precios reales."
2. Toca "Traer mi plata" y luego "Retirar en MoneyGram".
3. **Billetes**: elige $20.000, toca "Retirar" y confirma en Varial (una sola vez).
   Si la billetera ya tiene la plata de un ensayo, Varial no aparece.
4. En la ventana de MoneyGram: "Continuar" dos veces y luego "Retirar 5.77 USDC".
5. Muestra el número de referencia.
   "Con este número, ella recoge sus billetes en un punto MoneyGram."

### Si MoneyGram pide los datos
Todos son inventados y normalmente ya están escritos:

| Dato | Valor |
|---|---|
| Nombre | Marta Prueba, 15/01/1980 |
| Documento | Pasaporte de Colombia, AY345FE |
| Teléfono | +57 2145550100 |
| Dirección | Calle 32a Sur, Envigado, 055422, Colombia |

### Plan B: la tienda del barrio (`#mama` y `#tendero`)
1. **Mamá**: elige $5.000, toca "Pedir" y pone su huella.
   "Su plata queda guardada. Todavía no es del tendero."
2. **Tendero**: ve el pedido, entrega los billetes y toca "Entregué".
3. **Mamá**: cuenta los billetes y toca "Recibí". El tendero recibe su pago.

## 4. ¿Y si algo sale mal? (20 s)
- La tienda no tiene efectivo: la plata vuelve a Doña Marta.
- El tendero dice que entregó y no es verdad: ella toca "Algo salió mal" y decide la comunidad.
- Ella olvida confirmar: el tendero que entregó cobra a los 15 minutos.

## 5. La prueba (15 s)
Abrir el contrato en el explorador público: cada pedido y cada pago queda a la vista de todos.
https://stellar.expert/explorer/testnet/contract/CBGV7TLLCNIUOC7D6CHQBH6IRFOC2DJRLX4QBQPFVXA7WARHYYQHMZDJ

## 6. Qué es real y qué es simulado (15 s)
"El contrato y los pagos funcionan hoy en la red de prueba de Stellar.
El paso desde TuCOP usa precios reales, pero el viaje de la plata es una simulación.
El retiro pasa por el ambiente de prueba de MoneyGram: el pago en Stellar testnet se puede ver, los billetes no salen.
Los nombres son ficticios.
Lo que sigue: una prueba con una tienda del barrio y con ustedes."

## Cierre
"Su plata queda guardada hasta que usted diga Recibí."

## Antes de empezar
- [ ] Varial en Test Net, con USDC de prueba de faucet.circle.com
- [ ] Un retiro de práctica hecho antes, con su número a la mano
- [ ] Plan B: agregar `?demo` a la dirección; funciona con datos ficticios
