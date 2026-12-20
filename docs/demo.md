# Guion de la demo (3 minutos)

## 1. El problema (30 s)
"Doña Marta tiene su plata en el celular, en TuCOP. Hoy necesita billetes.
Pero una orden puede tardar hasta 24 horas.
Tiene plata, y no la puede usar."

## 2. La idea (20 s)
"Se llama Mano a Mano: del celular a la mano.
Nosotros buscamos el mejor camino por ella.
Su plata pasa por Stellar y sale en billetes, en un punto MoneyGram.
Ella solo ve pesos."

## 3. En vivo (90 s)
1. **TuCOP**: elige $20.000 y muestra "Le llegarían…".
   "Un solo número. Por dentro, comparamos rutas con precios reales."
2. Toca "Traer mi plata" y luego "Retirar en MoneyGram".
   "Este viaje es una simulación; los precios son de verdad."
3. **Billetes**: elige $20.000, toca "Retirar" y confirma en Varial (una sola vez).
   Si la billetera ya tiene la plata de un ensayo, Varial no aparece.
4. En la ventana de MoneyGram: "Continuar" dos veces y luego "Retirar … USDC" (cerca de 5,82).
   "Aquí sí hay un pago, en la red de prueba de Stellar."
5. Muestra el número de referencia.
   "Con este número y su documento, recoge los billetes."

**Si hay tiempo, en "Usar"**: "También puede enviar a su banco o a una billetera como Decaf".
Mostrarlo con `?demo#pagar`: un solo toque. La tarjeta Visa y Nequi son una simulación.

## 4. La prueba (15 s)
Abrir un retiro ya hecho, referencia 86961883:
https://stellar.expert/explorer/testnet/tx/1393b4bf9c24cf5b26542cccb714cda21c1493ee83c18832043e19bc671bd464

Si preguntan por el banco, abrir la transferencia de $4.000:
https://stellar.expert/explorer/testnet/tx/fe0d6ba695f99868958725cd051e0789078f30d2f62acada5aa052e07285e276

## 5. Los límites y lo que sigue (25 s)
"En la prueba, MoneyGram cobra 3 dólares: sirve mejor para montos medianos.
Para $2.000 o $5.000 ya tenemos un contrato con la tienda del barrio.
Lo que sigue: hablar con TuCOP y probarlo con ustedes."

## Cierre
"Su plata, en billetes, sin aprender nada de tecnología."

## Preguntas del jurado
| Pregunta | Respuesta |
|---|---|
| ¿Qué es simulado? | El viaje de Celo a Stellar. Los precios son reales. |
| ¿Los billetes son reales? | No. Es el ambiente de prueba de MoneyGram. |
| ¿Qué ruta usan? | LI.FI, el motor de Jumper: COPm → USDT en Celo, y un puente directo a USDC en Stellar. Hay dos rutas de respaldo. |
| ¿La transferencia es real? | El pago va a la red de prueba de Stellar. El banco es ficticio. |
| ¿Están conectados con Decaf? | No todavía. El pago va a una cuenta de demostración; la tarjeta y Nequi son simulados. |
| ¿Por qué Stellar? | Ahí está USDC y la salida a efectivo de MoneyGram. |
| ¿Y los montos pequeños? | La tienda del barrio: la plata queda guardada en un contrato. |
| ¿De quién son los datos? | De nadie: Marta Prueba es inventada. |
| ¿Quién guarda la plata? | En la tienda, el contrato. Nosotros no. |

## Si MoneyGram pide los datos
Todos son inventados y normalmente ya están escritos:

| Dato | Valor |
|---|---|
| Nombre | Marta Prueba, 15/01/1980 |
| Documento | Pasaporte de Colombia, AY345FE |
| Teléfono | +57 2145550100 |
| Dirección | Calle 32a Sur, Envigado, 055422, Colombia |

## Si algo falla
- **MoneyGram no abre**: agregar `?demo` a la dirección; muestra una simulación.
- **Solo sale una ruta de 20 minutos**: se acabaron las consultas de precios de LI.FI. La página lo explica; el resto de la demo sigue igual.
- **No hay internet**: mostrar las capturas del retiro 86961883.
- **Preguntan por la tienda**: abrir `#mama` y `#tendero`. Ella pide, el tendero entrega, ella toca "Recibí" y él cobra.

## Antes de empezar
- [ ] La página abierta, en el mismo navegador del ensayo
- [ ] Varial en Test Net, con al menos 6 USDC de prueba (cada envío de ensayo de $4.000 gasta cerca de 1,16)
- [ ] Las capturas y el enlace del pago a la mano
