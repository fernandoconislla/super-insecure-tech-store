(function(){
'use strict';
// Each entry corresponds to the visible UI fields for one /challenges screen.
// The request/response code blocks deliberately have no translation entries.
window.SITS_CHALLENGE_ES={
api01:{
title:"Autorización incorrecta a nivel de objeto",
subtitle:"Autorización incorrecta a nivel de objeto",
scenario:"La tienda permite a los clientes consultar su historial de pedidos y los detalles de sus compras.",
question:"¿Es posible acceder sin autorización a pedidos que pertenecen a otros clientes?",
teaser:"Comprueba si la API permite acceder a pedidos que pertenecen a otro cliente.",
steps:[
["Paso 1. Autenticarse como Alice","Inicia sesión en la tienda con las credenciales de demostración de Alice. Conserva el access_token devuelto por la API para las solicitudes posteriores.","Alice recibe un JWT válido. Su user.id es 101. El token mostrado es un marcador de posición porque su valor se genera dinámicamente."],
["Paso 2. Consultar los pedidos de Alice","Recupera el historial de pedidos de Alice mediante el mismo endpoint que utiliza la tienda.","Con los datos iniciales del laboratorio, el historial de Alice contiene el pedido 5001."],
["Paso 3. Consultar un pedido propio","Abre el pedido 5001 desde el historial de Alice para establecer el comportamiento legítimo del endpoint de detalles del pedido.","El pedido 5001 pertenece al cliente 101 y coincide con el usuario autenticado."],
["Paso 4. Acceder al pedido de otro cliente","Conserva el JWT de Alice sin cambios y modifica únicamente el identificador del pedido de 5001 a 5002. Comprueba si existe un pedido consecutivo y a quién pertenece.","El pedido 5002 pertenece al cliente 102, pero el servidor devuelve sus detalles al usuario 101. Esto demuestra BOLA."]
],
root:"El servidor autentica al solicitante al devolver los detalles del pedido, pero la consulta a la base de datos utiliza solamente el ID del pedido y no lo compara con el customer_id del usuario autenticado.",
fix:"Aplica autorización a nivel de objeto en todas las consultas de pedidos: verifica conjuntamente el ID solicitado y el customer_id autenticado; devuelve HTTP 403 o 404 si el cliente no es propietario del pedido o carece de acceso.",
after:"Con el JWT de Alice, GET /api/v1/orders/5002 debe devolver HTTP 403 o 404, mientras que GET /api/v1/orders/5001 debe seguir devolviendo su propio pedido."
},
api02:{
title:"Autenticación incorrecta",
subtitle:"Autenticación incorrecta",
scenario:"El equipo de desarrollo valida incorrectamente los JWT en GET /api/v1/orders, el endpoint que utiliza Alice para consultar su historial de pedidos.",
question:"¿Puede Alice aprovechar este fallo de validación para suplantar a otro cliente y acceder a sus pedidos?",
teaser:"Observa cómo verifica la API la identidad cuando se utilizan tokens de autenticación.",
steps:[
["Paso 1. Obtener el JWT de Alice","Inicia sesión con las credenciales de demostración de Alice y conserva el JWT real recibido en access_token. Los tokens ilustrativos del paso 3 no sustituyen al token recién emitido.","Se emite un JWT firmado para el cliente 101."],
["Paso 2. Consultar el historial de pedidos legítimo","Con el JWT de Alice sin modificar, consulta el endpoint de pedidos utilizado por la tienda.","El historial de Alice incluye el pedido 5001 tras restablecer el laboratorio."],
["Paso 3. Decodificar, modificar y volver a codificar el JWT","Abre la solicitud del paso 2 en Burp Suite Repeater e inspecciona el JWT con JWT Editor. Opcionalmente, utiliza https://jwt.io/ para examinar su estructura; nunca compartas tokens reales ni claves privadas. En JWT Editor, cambia únicamente sub de \"101\" a \"102\", conserva las demás declaraciones y aplica el token codificado modificado a la solicitud. NO uses Sign ni generes una nueva firma. Si la extensión modifica la firma original, reconstruye manualmente ORIGINAL_HEADER.BASE64URL(MODIFIED_PAYLOAD).ORIGINAL_SIGNATURE, utilizando el segmento central recodificado sin relleno Base64URL. Confirma que solo ha cambiado el segmento central del JWT en la petición HTTP. Los JWT completos del ejemplo utilizan una clave ficticia y son ilustrativos, no son tokens válidos de la tienda; utiliza el JWT recién emitido por el laboratorio.","El JWT de prueba contiene sub=102 y conserva los segmentos primero y tercero del token original de Alice. Como se modificó la carga útil, la firma original ya no es válida. El JWT ilustrativo podría haber caducado y no debe utilizarse para probar la API."],
["Paso 4. Solicitar pedidos con el token manipulado","Envía el JWT modificado al endpoint de historial de pedidos utilizado por la tienda.","La API responde con HTTP 200 y devuelve el pedido 5002 de Bob pese a que la firma del JWT no es válida."],
["Paso 5. Comparar con un endpoint protegido","Envía exactamente el mismo JWT modificado al endpoint de cuenta para comparar la validación de firmas JWT.","La API responde con HTTP 401. Esta diferencia confirma que la verificación de firmas JWT falta únicamente en el endpoint de historial de pedidos."]
],
root:"El controlador real de GET /api/v1/orders decodifica las declaraciones del JWT sin verificar la firma, por lo que confía en un sub falsificado. Otros endpoints, incluido /api/v1/account, sí comprueban correctamente la firma.",
fix:"Utiliza el mismo verificador criptográfico de JWT en GET /api/v1/orders y en todos los endpoints protegidos, validando firma, emisor, audiencia y caducidad del token.",
after:"Un JWT con la carga útil modificada y una firma inválida debe devolver HTTP 401 desde GET /api/v1/orders. Un JWT válido de Alice debe seguir mostrando únicamente sus pedidos."
},
api03:{
title:"Autorización incorrecta a nivel de propiedades de objeto",
subtitle:"Autorización incorrecta a nivel de propiedades del objeto",
scenario:"Alice está completando una compra en Super Insecure Tech Store. Aunque la tienda establece los precios de los productos, el proceso de pago valida incorrectamente las propiedades enviadas por el cliente.",
question:"¿Es posible que Alice modifique el precio de un producto durante el pago y complete la compra por menos del importe anunciado?",
teaser:"Comprueba si una petición a la API permite modificar campos de producto protegidos.",
steps:[
["Paso 1. Inspeccionar el carrito de Alice","Inicia sesión como Alice e inspecciona su carrito de compras. En el estado inicial del laboratorio contiene un concentrador USB-C (producto 1001) a USD 39.00. La respuesta muestra el objeto completo del carrito en su estado inicial.","El carrito pertenece a Alice y contiene el producto 1001, cantidad 1, precio unitario 39.00 y total USD 39.00."],
["Paso 2. Interceptar la solicitud de pago","Selecciona el método de pago de Alice y captura la solicitud de confirmación con Burp Suite. Tras restablecer el laboratorio, el ID del método de pago de demostración es 1; compruébalo en la interfaz o con GET /api/v1/account/payment-methods antes de enviar una compra. Envía la solicitud a Repeater sin completar el pago en el navegador. Si el carrito contiene otros productos, usa sus identificadores y cantidades reales.","La solicitud legítima solo especifica producto y cantidad; el cliente no debería tener autorización para establecer el precio. La compra no se confirma hasta que se envía la solicitud."],
["Paso 3. Manipular el precio durante el pago","En Burp Suite Repeater, añade únicamente price: 0.01 al producto del pedido sin cambiar product_id ni quantity. Envía la solicitud una sola vez: un pago exitoso registra un pedido, reduce las existencias y vacía el carrito. El ID previsto es 5003 con los datos restablecidos; de otro modo, utiliza el order_id devuelto por la respuesta.","HTTP 201. La API confía en el precio proporcionado por Alice y confirma un pedido por USD 0.01 en lugar de los USD 39.00 legítimos."],
["Paso 4. Verificar el pedido almacenado","Recupera el pedido confirmado con el order_id del paso anterior. La fecha de creación es dinámica; <CREATED_AT> representa el valor ISO 8601 devuelto por el servidor. Los ID de pedidos y líneas pueden variar si ya existen compras en la base de datos.","El servidor devuelve el pedido de Alice con el producto a 0.01, confirmando que el importe manipulado se almacenó en la base de datos y no solo se reflejó en la respuesta de pago."]
],
root:"POST /api/v1/cart/checkout acepta la propiedad price proporcionada por el cliente dentro de items y la utiliza para calcular y guardar el total del pedido. El cliente controla una propiedad sensible que debería establecer exclusivamente el servidor.",
fix:"Rechaza propiedades inesperadas en el esquema de solicitudes de pago y calcula los precios y totales exclusivamente a partir de los datos de productos confiables del servidor. Nunca aceptes un precio unitario proporcionado por el cliente.",
after:"Si se proporciona price: 0.01, el pago debe rechazar la propiedad o ignorarla y calcular USD 39.00 para el producto 1001. Un pago legítimo sin esa propiedad debe seguir funcionando."
},
api04:{
title:"Consumo de recursos sin restricciones",
subtitle:"Consumo de recursos sin restricciones",
scenario:"La tienda permite a los clientes buscar productos en el catálogo.",
question:"¿Es posible provocar un consumo excesivo de recursos mediante la función de búsqueda de productos?",
teaser:"Observa cómo afectan las solicitudes exigentes de la API a la CPU, la memoria y el tiempo de respuesta.",
steps:[
["Paso 1. Autenticarse y establecer la línea base de recursos","Inicia sesión como administrador de la tienda. Abre /monitor en la interfaz administrativa y observa CPU, RAM y latencia antes de generar tráfico adicional. Las métricas son reales y varían según el equipo.","HTTP 200 con valores numéricos de cpu, ram y latency (se muestran cifras ilustrativas). Registra los valores reales de referencia; no consideres las mediciones del ejemplo como garantías."],
["Paso 2. Medir una solicitud normal del catálogo","Solicita una página del catálogo con el tamaño predeterminado en Burp Repeater. Registra la duración y el tamaño de la respuesta y compáralos con las métricas del monitor.","HTTP 200 con 10 productos y un total de 40000 en el laboratorio restablecido. El fragmento JSON omite los registros de productos; latency_ms es ilustrativo. Registra el tiempo transcurrido y los bytes antes de ampliar la solicitud."],
["Paso 3. Aumentar el tamaño permitido de la respuesta","Cambia únicamente el límite de paginación en la misma solicitud, de 10 a 1000; no aumentes la concurrencia al mismo tiempo. Compara los resultados con los valores iniciales.","HTTP 200 con 1000 registros de productos. El fragmento omite los productos y muestra una latencia ilustrativa. La respuesta más grande evidencia un tamaño de página controlado por el cliente sin límite estricto, pero no necesariamente un agotamiento de recursos."],
["Paso 4. Observar la carga de búsqueda y comparar métricas","Ejecuta una búsqueda de productos con un tamaño de página grande y, opcionalmente, repítela en un lote pequeño de hasta cuatro solicitudes paralelas. Compara tiempo de respuesta, bytes, CPU, RAM y latencia reales antes, durante y después del lote. Detente cuando hayas obtenido evidencia suficiente.","La búsqueda responde HTTP 200 y el monitor muestra el coste real de las solicitudes. Informa cualquier cambio observado; el aumento de uso de recursos o la ralentización dependen del entorno y no deben inventarse."]
],
root:"Los listados y búsquedas del catálogo admiten tamaños de página muy grandes controlados por el cliente y cargas de búsqueda sin un presupuesto estricto de recursos impuesto por el servidor.",
fix:"Aplica límites máximos de tamaño de página, coste de consulta y tiempo de ejecución, además de un control adecuado de solicitudes y supervisión de recursos.",
after:"Una solicitud que exceda el máximo de página debe rechazarse (por ejemplo, con HTTP 422) o limitarse a un máximo explícito y documentado. Las búsquedas repetidas de forma controlada deben mantenerse dentro de límites definidos de recursos y frecuencia."
},
api05:{
title:"Autorización incorrecta a nivel de función",
subtitle:"Autorización incorrecta a nivel de función",
scenario:"Solo los administradores deberían poder gestionar el inventario de productos de la tienda.",
question:"¿Es posible que un cliente modifique las existencias de un producto sin permisos de administrador?",
teaser:"Comprueba si la API restringe las acciones administrativas a los usuarios autorizados.",
steps:[
["Paso 1. Consultar el producto y registrar las existencias originales","Inicia sesión como Alice para obtener <ALICE_TOKEN>. Recupera el producto 1000 y anota las existencias actuales; la base de datos inicial tiene 20 unidades.","HTTP 200. El producto 1000 tiene 20 unidades inmediatamente después de Restablecer datos del laboratorio; el fragmento de respuesta muestra únicamente los campos relevantes."],
["Paso 2. Identificar la operación privilegiada de inventario","Inicia sesión como administrador de la tienda y abre Gestión de productos. Captura la solicitud utilizada por el editor para modificar las existencias y envíala a Burp Repeater, sin confirmar el cambio administrativo. Compara el rol necesario para administrar productos con el rol de cliente de Alice.","La interfaz de administración utiliza PATCH /api/v1/products/1000 para editar el inventario. El ejemplo muestra una solicitud legítima de administrador; no la envíes antes de reproducir la evasión con una cuenta de cliente."],
["Paso 3. Repetir la operación administrativa con el JWT de Alice","Conserva el método HTTP, la ruta y el cuerpo JSON, pero sustituye el valor de Authorization por el token de cliente de Alice sin modificar.","HTTP 200 en lugar de HTTP 403. El endpoint de actualización de productos verifica que exista un inicio de sesión válido, pero no exige el rol de administrador."],
["Paso 4. Verificar el cambio de inventario no autorizado","Recupera el producto sin credenciales privilegiadas y compara sus existencias con las registradas en el paso 1.","Las existencias almacenadas cambian de 20 a 50 aunque la actualización provino de un cliente. Los ejemplos muestran solo los campos relevantes de la respuesta."]
],
root:"El controlador PATCH del producto valida el JWT, pero permite que identidades autenticadas con rol de cliente ejecuten la operación de actualización de inventario sin comprobar el rol de administrador.",
fix:"Aplica autorización a nivel de función tanto en el controlador de la API como en la capa de operaciones; rechaza a los usuarios no administradores antes de realizar cualquier actualización de la base de datos.",
after:"Con el JWT de Alice, PATCH /api/v1/products/1000 con {\"stock\":50} debe devolver HTTP 403 y una solicitud GET posterior debe mostrar las existencias sin cambios. Un administrador legítimo debe seguir pudiendo actualizar el inventario."
},
api06:{
title:"Acceso sin restricciones a flujos de negocio sensibles",
subtitle:"Acceso sin restricciones a flujos de negocio sensibles",
scenario:"La tienda ofrece un producto de edición limitada cuya compra está restringida a una unidad por cliente.",
question:"¿Es posible comprar más unidades de las permitidas?",
teaser:"Comprueba si la API aplica los límites de compra de los productos restringidos.",
steps:[
["Paso 1. Confirmar la restricción de compra","Inicia sesión como Alice y recupera el producto 1006 (teclado de edición limitada). Antes de repetir la prueba, utiliza Restablecer datos del laboratorio si Alice ya compró este producto. La base de datos inicial contiene 5 unidades y un límite de una unidad por cliente.","HTTP 200. El producto es de edición limitada y max_per_customer vale 1. La respuesta de ejemplo muestra los campos relevantes; la API también puede devolver image_path."],
["Paso 2. Verificar la restricción del carrito y preparar el pago","Con el carrito de Alice vacío, intenta añadir 2 unidades y observa que el backend aplica el límite. Después añade solo 1 unidad, abre el carrito y selecciona su método de pago. Si el carrito contiene un concentrador USB-C precargado, elimínalo primero para aislar el producto 1006.","Añadir quantity: 2 devuelve HTTP 422. Añadir quantity: 1 devuelve HTTP 200 y deja una unidad en el carrito. Todavía no se ha completado ninguna compra."],
["Paso 3. Manipular la cantidad durante el pago","En el carrito, selecciona el método de pago y captura la solicitud de confirmación con Burp Suite Intercept activado. La solicitud legítima contiene quantity: 1. Envíala a Repeater y cambia únicamente items[0].quantity a 2. No completes primero el pago legítimo: confirmaría el pedido, reduciría las existencias y vaciaría el carrito. El ID de método de pago 1 pertenece a Alice en los datos iniciales; si es diferente, consulta GET /api/v1/account/payment-methods.","HTTP 201. Con los datos iniciales, el pedido 5003 registra dos unidades por USD 298.00. El order_id puede variar. El límite se verificó usando quantity 1 almacenado en el carrito, pero el pedido utilizó quantity 2 del cuerpo de la solicitud."],
["Paso 4. Verificar el límite de compra superado","Con el JWT original de Alice, consulta el contador de compras de edición limitada. Compara la cantidad comprada con max_per_customer del paso 1. También puedes consultar GET /api/v1/orders/<ORDER_ID> con el ID devuelto en el pago.","HTTP 200. purchased: 2 confirma que Alice adquirió dos unidades del producto 1006 a pesar del límite comercial de una unidad por cliente."]
],
root:"El pago comprueba el límite por cliente frente a la cantidad almacenada en el carrito SQLite, pero luego utiliza items[].quantity del cuerpo de la solicitud para crear el pedido y reducir las existencias. Para productos limitados, solo comprueba la cantidad modificada contra las existencias y límites generales, sin volver a contrastarla con max_per_customer.",
fix:"Utiliza únicamente cantidades autorizadas por el servidor o vuelve a validar la cantidad efectiva proporcionada por el cliente frente al historial de compras y max_per_customer dentro de la transacción. Conserva las comprobaciones de existencias y el bloqueo del carrito. No confíes en otras propiedades sensibles, como price (API03).",
after:"El pago debe devolver HTTP 409 o 422 cuando una cantidad supere max_per_customer. No debe crear un pedido ni reducir las existencias. Una compra legítima de una sola unidad debe seguir funcionando."
},
api07:{
title:"Falsificación de solicitudes del lado del servidor",
subtitle:"Falsificación de solicitudes del lado del servidor",
scenario:"La tienda permite a los administradores importar imágenes de productos desde direcciones URL externas.",
question:"¿Es posible utilizar esta funcionalidad para acceder a servicios internos del servidor?",
teaser:"Explora cómo trata la API las URL enviadas para importar imágenes desde el servidor.",
steps:[
["Paso 1. Autenticarse como administrador y localizar la importación de imágenes","Inicia sesión como administrador de la tienda y abre la función de importación de imágenes del producto 1000. Observa la solicitud HTTP POST que obtiene una imagen desde una URL externa; la solicitud debe incluir el JWT del administrador.","HTTP 200 y un JWT del administrador de la tienda. El fragmento de respuesta omite el objeto user; utiliza el token real devuelto en Burp Repeater."],
["Paso 2. Solicitar el portal interno mediante el importador","Modifica el campo URL del POST de importación para apuntar al servicio HTTP de loopback del contenedor. No intentes acceder a recursos fuera del laboratorio aislado.","HTTP 200. La vista previa revela la página inicial del portal interno y un enlace a /staff. El fragmento de respuesta abrevia el HTML devuelto; no se guarda ninguna imagen."],
["Paso 3. Recuperar el directorio interno de empleados","Utiliza la ruta /staff descubierta en la respuesta anterior con el mismo endpoint de importación y el token de administrador.","La vista previa contiene un directorio JSON de cuatro empleados ficticios, no una imagen. El fragmento muestra un empleado; la vista previa real también incluye ID, departamentos y otros empleados."],
["Paso 4. Confirmar el acceso del servidor a un recurso interno","Compara la URL interna solicitada con los puertos visibles desde el host. El destino escucha en el puerto 80 del loopback del contenedor y no está expuesto como ruta pública directa; el backend lo solicita en nombre del navegador.","El GET directo de /staff en la tienda pública lo gestiona la SPA de React, no el servicio de directorio interno. En cambio, el importador devolvió el JSON interno. Esto demuestra SSRF."]
],
root:"El importador de imágenes obtiene URL HTTP/HTTPS arbitrarias suministradas por el solicitante sin excluir destinos de loopback ni redes privadas, y después devuelve contenido que no es una imagen en la vista previa.",
fix:"Permite únicamente orígenes de imágenes aprobados, bloquea destinos loopback, privados y link-local, vuelve a validar DNS y redirecciones y aplica controles de salida de red.",
after:"POST /api/v1/products/1000/image/import con http://127.0.0.1:80/ o http://127.0.0.1:80/staff debe rechazar el destino. La vista previa no debe contener HTML interno ni JSON de empleados."
},
api08:{
title:"Configuración de seguridad incorrecta",
subtitle:"Configuración de seguridad incorrecta",
scenario:"La tienda permite a los clientes ver los detalles de sus pedidos.",
question:"¿Es posible provocar un error que revele información interna de la aplicación?",
teaser:"Inspecciona las respuestas de error de la API para detectar detalles internos innecesarios.",
steps:[
["Paso 1. Autenticarse como Alice","Inicia sesión con la cuenta de demostración de Alice y copia el access_token actual. Este token es obligatorio: no se puede acceder al endpoint vulnerable sin autenticación.","Alice recibe un JWT válido. El fragmento de respuesta omite el objeto user y sustituye el JWT dinámico real por un marcador de posición."],
["Paso 2. Confirmar el comportamiento legítimo de los detalles de pedidos","Con el JWT de Alice, solicita un ID de pedido real antes de modificar la entrada. En los datos iniciales, el pedido 5001 pertenece a Alice.","HTTP 200 y los detalles del pedido de Alice. El fragmento omite la fecha de creación y el array de productos; este es el comportamiento normal de referencia."],
["Paso 3. Provocar diagnósticos de error detallados con un ID sencillo","En Burp Repeater, sustituye únicamente el identificador numérico del pedido por abc y conserva el JWT de Alice sin cambios.","HTTP 500 en lugar de un 400 mínimo. La respuesta incluye una excepción de base de datos, texto SQL, traza de pila y ruta interna. Los marcadores detail y stack representan cadenas que dependen del entorno."],
["Paso 4. Confirmar la divulgación de información","Inspecciona cada campo JSON devuelto e identifica nombres de tablas o columnas en query, nombre del archivo fuente interno en source y detalles de ejecución del servidor en stack. Esto demuestra divulgación detallada de errores, no inyección SQL.","La misma solicitud malformada expone de forma reproducible diagnósticos internos a un cliente autenticado normal. El cliente no debería recibir consultas SQL, trazas de pila ni rutas de código fuente."]
],
root:"Cuando un solicitante autenticado proporciona un ID de pedido inválido, el controlador intencionalmente vulnerable ejecuta una consulta incorrecta a la base de datos y serializa la excepción, el SQL y la traza de pila en la respuesta HTTP.",
fix:"Valida los ID de pedidos al recibir la solicitud de API y devuelve errores HTTP 400 genéricos. Registra internamente los detalles técnicos sin exponer consultas, trazas de pila ni rutas del código fuente a los clientes.",
after:"GET /api/v1/orders/abc con un JWT válido de Alice debe devolver HTTP 400 y un cuerpo mínimo, por ejemplo {\"error\":\"Invalid order ID\"}, sin campos query, stack, source ni detail. Los ID válidos deben seguir funcionando."
},
api09:{
title:"Gestión incorrecta del inventario de API",
subtitle:"Gestión incorrecta del inventario de API",
scenario:"La tienda ofrece una API documentada para que los clientes consulten sus pedidos.",
question:"¿Es posible descubrir un endpoint oculto que exponga pedidos sin autenticación?",
teaser:"Compara las versiones de API expuestas y sus controles de acceso.",
steps:[
["Paso 1. Descubrir la API de pedidos alternativa en JavaScript","Abre /shop, presiona F12 y localiza el paquete principal en Sources > /assets/ (index-<hash>.js). Formatea el código o utiliza un embellecedor de JavaScript. Busca el término general orders y examina las referencias a la API encontradas; no busques una ruta que aún no conozcas.","El paquete hace referencia tanto a /api/v1/orders, la ruta admitida, como a /api/v2/orders-test, la ruta no documentada. El fragmento representa la referencia relevante del código; el empaquetado puede renombrar las variables locales."],
["Paso 2. Confirmar que el endpoint documentado requiere autenticación","En Burp Repeater, llama a la API principal de pedidos sin la cabecera Authorization.","HTTP 401. La API admitida para el historial de pedidos del cliente requiere un token."],
["Paso 3. Consultar la versión no documentada sin token","Cambia la ruta por el endpoint v2 descubierto en JavaScript. No incluyas Authorization ni cookies de sesión.","HTTP 200 sin autenticación. En los datos iniciales, la respuesta contiene los pedidos de Alice y Bob; si existen compras adicionales, el mismo array incluye todos los pedidos almacenados, desde el más reciente."],
["Paso 4. Verificar el exceso de información y la falta de inventario","Inspecciona customer, items y payment en registros con diferentes valores de customer_id. Compara la respuesta con la lista protegida de v1. Para nuevos pedidos pagados, payment solo contiene metadatos ficticios enmascarados; los pedidos iniciales tienen payment:null.","El endpoint sin administrar filtra los historiales de todos los clientes, nombres, correos, productos comprados, cantidades, precios y cualquier dato de pago enmascarado disponible, como marca, last4 y status. No figura en el inventario oficial de Swagger."]
],
root:"Un endpoint experimental v2 publicado falta en el inventario de API administrado, no exige autenticación ni autorización por cliente y devuelve todos los pedidos con detalles innecesarios sobre clientes y compras.",
fix:"Inventaría todas las versiones y endpoints publicados de la API. Retira las rutas obsoletas o experimentales; si se mantienen, aplica verificación JWT uniforme, autorización limitada al cliente y minimización de datos.",
after:"GET /api/v2/orders-test sin la cabecera Authorization debe devolver HTTP 404 si se retira o HTTP 401 si se protege. Si se mantiene, la ruta debe devolver únicamente los pedidos accesibles para el cliente autenticado y omitir datos personales o de pago innecesarios."
},
api10:{
title:"Consumo inseguro de API",
subtitle:"Consumo inseguro de API de terceros",
scenario:"La tienda importa actualizaciones de productos desde su proveedor externo, Meridian Supply.",
question:"¿Es posible ejecutar JavaScript malicioso en la tienda a través del proveedor?",
teaser:"Observa cómo valida y muestra la API los datos recibidos de los proveedores.",
steps:[
["Paso 1. Insertar HTML en la descripción del proveedor","Abre http://10.10.10.10:8091/supplier/login e inicia sesión como admin/admin. Busca Wireless Headphones, sustituye únicamente su descripción por el HTML de prueba y guarda los cambios; conserva el precio 79.99. Puedes inspeccionar el PATCH equivalente del portal del proveedor con Burp.","El proveedor guarda una revisión más reciente del producto; la versión 2 es ilustrativa para un laboratorio recién restablecido. El fragmento de respuesta omite image_url y las marcas de tiempo. La tienda todavía no ha sincronizado el cambio."],
["Paso 2. Identificar la revisión del proveedor pendiente de importar","Inicia sesión en Super Insecure Tech Store como administrador, abre /integrations y selecciona Refresh pending. También puedes capturar su solicitud autenticada a la API.","La lista de pendientes incluye SUP-1002 porque la revisión del proveedor es más nueva que la versión importada por la tienda. El fragmento omite los metadatos opcionales."],
["Paso 3. Importar la descripción controlada por el proveedor","En Integraciones, pulsa Update Pending Products. Observa la solicitud de la API con Burp: la tienda obtiene los datos del proveedor externo y almacena la descripción modificada sin sanearla.","La importación informa que se actualizó un producto del proveedor (si solo SUP-1002 está pendiente). El nuevo HTML se guarda como descripción del producto, mientras que el precio unitario permanece en 79.99."],
["Paso 4. Confirmar XSS almacenado en el navegador del cliente","Primero consulta el producto para confirmar que su descripción contiene el HTML. Después abre /shop en una pestaña nueva del navegador y busca Wireless Headphones. Una cadena JSON por sí sola no demuestra ejecución de JavaScript; la alerta del navegador constituye la evidencia.","La API del producto devuelve el HTML almacenado sin escapar y la tienda lo renderiza como HTML. El navegador ejecuta alert(1) y muestra 1. La respuesta de producto del ejemplo incluye únicamente los campos relevantes."]
],
root:"La tienda confía en el catálogo de productos de un tercero y almacena la descripción como HTML. Después, el frontend React renderiza valores controlados por el proveedor mediante dangerouslySetInnerHTML sin saneamiento.",
fix:"Valida las cargas útiles del proveedor, renderiza las descripciones no confiables como texto escapado (o aplica una lista estricta de etiquetas HTML permitidas) y añade una CSP como defensa adicional. Conserva la validación de precios y otros controles de integridad del proveedor.",
after:"Después de guardar y sincronizar la misma descripción, GET /api/v1/products/1101 puede devolver texto seguro o marcado saneado, pero abrir /shop nunca debe ejecutar JavaScript procedente de esa descripción."
}
};
})();