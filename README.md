# E-Commerce Surf & Skate Shop

**Universidad Técnica Nacional (UTN) — Sede del Pacífico**
**Carrera:** Ingeniería en Tecnologías de Información
**Curso:** ITI-621 — Tecnologías y Sistemas Web III
**Profesor:** Jorge Ruiz
**Fecha de entrega:** 09 de diciembre de 2026

**Integrantes:**

- Jeremy Delgado Barboza
- Francisco Quirós Alvarado
- Yordi Contreras Zamora

**Sitio publicado:** https://surf-skate-shop.web.app
**Repositorio:** https://github.com/yorconza/Surf_Skate_Shop

---

## 1. Descripción del problema

El proyecto consiste en desarrollar una aplicación web de comercio electrónico para una tienda de **Surf & Skate** (tablas, indumentaria, calzado y marcas/categorías). La solución usa **Google Firebase** para autenticación, base de datos no relacional, hosting y notificaciones, y **Supabase Storage** para el almacenamiento de imágenes. Permite gestionar el catálogo y los usuarios, realizar compras con descuento de inventario y generar consultas y reportes exportables a PDF.

---

## 2. Objetivos

1. Implementar una aplicación web para la tienda Surf & Skate utilizando Google Firebase (Authentication, Firestore, Hosting y notificaciones) y Supabase Storage para los archivos.
2. Desarrollar la gestión de usuarios y perfiles, los cuatro mantenimientos base (CRUDs) y el proceso principal de compra con actualización de inventario.
3. Construir las consultas y reportes en pantalla con exportación a PDF y documentar el sistema con diagramas de secuencia UML en Mermaid y conclusiones técnicas.

---

## 3. Tecnologías utilizadas

- **Frontend:** HTML5, CSS3 (Bootstrap 5 y hojas de estilo propias) y JavaScript (ES Modules con Vite).
- **Entorno de desarrollo:** Node.js.
- **Google Firebase:** Authentication (correo/contraseña y Google), Cloud Firestore, Hosting y Cloud Messaging (notificaciones).
- **Supabase:** Storage (bucket público `surfskate`) para fotos de perfil, reseñas, productos e imágenes del sitio.
- **Reportes:** jsPDF y jspdf-autotable.
- **Control de versiones:** Git y GitHub.

---

## 4. Módulos del sistema

- **Usuarios y perfiles:** registro (correo/contraseña y Google), inicio de sesión, recuperación de contraseña, edición de perfil con fotografía, cierre de sesión por inactividad (30 min) y validación de sesión según rol (Cliente o Administrador) y estado activo.
- **Mantenimientos base (4 CRUDs):**
  1. Tablas (Surf & Skate).
  2. Ropa y Calzado.
  3. Marcas / Categorías.
  4. Gestión de Clientes (activar/desactivar, rol, edición).
- **Proceso principal:** carrito, registro de la orden con transacción que descuenta el stock por talla, recibo digital, historial de recibos y notificación.
- **Reseñas:** los clientes califican productos y adjuntan una foto.
- **Consultas y reportes (.PDF):** Inventario (con filtros) y Stock bajo (con umbral configurable) sobre datos base, y Ventas sobre órdenes. Todos se ven en pantalla y se exportan a `.pdf`.
- **Notificaciones:** bienvenida, compra realizada y reseña enviada (cliente); stock bajo y nueva orden (administrador).
- **Acerca de:** equipo de trabajo, tecnologías aplicadas y producto final.

---

## 5. Diagramas de secuencia UML (Mermaid)

### 5.1 Registro de usuario

```mermaid
sequenceDiagram
  autonumber
  actor Usuario
  participant UI as register.js
  participant Auth as Firebase Auth
  participant DB as Firestore (users)

  Usuario->>UI: Completa nombre, correo, teléfono, ciudad y contraseña
  UI->>UI: Valida campos y formato de teléfono
  UI->>Auth: createUserWithEmailAndPassword()
  Auth-->>UI: Usuario creado (uid)
  UI->>DB: setDoc(users/uid) con role "client" y active true
  DB-->>UI: Perfil guardado
  UI->>Auth: signOut()
  UI-->>Usuario: Mensaje de éxito y redirección a login
```

### 5.2 Inicio de sesión (correo y Google) y control de acceso

```mermaid
sequenceDiagram
  autonumber
  actor Usuario
  participant UI as login.js
  participant Auth as Firebase Auth
  participant DB as Firestore (users)
  participant Guard as requireAuth / requireAdmin

  alt Correo y contraseña
    Usuario->>UI: Ingresa credenciales
    UI->>Auth: signInWithEmailAndPassword()
  else Google
    Usuario->>UI: Presiona "Continuar con Google"
    UI->>Auth: signInWithPopup(GoogleAuthProvider)
  end
  Auth-->>UI: Usuario autenticado
  UI->>DB: getDoc(users/uid) (crea el perfil si es la primera vez con Google)
  DB-->>UI: Perfil con role y active
  alt Cuenta inactiva
    UI->>Auth: signOut()
    UI-->>Usuario: Mensaje "cuenta desactivada"
  else Cuenta activa
    UI-->>Usuario: Redirige según el rol
  end
  Note over Guard,DB: En cada página protegida el guard vuelve a leer el perfil en Firestore. Si no es admin, no entra al panel.
```

### 5.3 Perfil y subida de foto a Supabase

```mermaid
sequenceDiagram
  autonumber
  actor Cliente
  participant UI as profile.js
  participant Upload as uploadService
  participant SB as Supabase Storage
  participant DB as Firestore (users)

  Cliente->>UI: Selecciona foto y guarda cambios
  UI->>Upload: uploadImage(file, "profiles/uid/...")
  Upload->>SB: storage.from("surfskate").upload()
  SB-->>Upload: Archivo guardado
  Upload->>SB: getPublicUrl()
  SB-->>Upload: URL pública
  Upload-->>UI: { url, path }
  UI->>DB: updateDoc(users/uid) con name, phone, address, city, photoURL
  DB-->>UI: Confirmación
  UI-->>Cliente: Perfil actualizado con la nueva foto
```

### 5.4 CRUD de Tablas

```mermaid
sequenceDiagram
  autonumber
  actor Admin
  participant UI as crud-boards.js
  participant Upload as uploadService
  participant SB as Supabase Storage
  participant Service as productsService
  participant DB as Firestore (products)

  Admin->>UI: Llena el formulario de la tabla y adjunta imagen
  opt Imagen seleccionada
    UI->>Upload: uploadImage(file, "products/...")
    Upload->>SB: Sube la imagen
    SB-->>Upload: URL pública
    Upload-->>UI: URL de la imagen
  end
  UI->>Service: createProduct() / updateProduct() / deleteProduct()
  Service->>DB: addDoc / updateDoc / deleteDoc (category "board")
  DB-->>Service: Confirmación
  Service-->>UI: Lista actualizada
  UI-->>Admin: Tabla refrescada y mensaje de confirmación
```

### 5.5 CRUD de Ropa y Calzado

```mermaid
sequenceDiagram
  autonumber
  actor Admin
  participant UI as crud-apparel.js
  participant Upload as uploadService
  participant SB as Supabase Storage
  participant Service as productsService
  participant DB as Firestore (products)

  Admin->>UI: Ingresa datos, tallas con stock e imagen
  opt Imagen seleccionada
    UI->>Upload: uploadImage(file, "products/...")
    Upload->>SB: Sube la imagen
    SB-->>Upload: URL pública
    Upload-->>UI: URL de la imagen
  end
  UI->>Service: createProduct() / updateProduct() / deleteProduct()
  Service->>DB: Guarda en "products" (category apparel o footwear)
  DB-->>Service: Confirmación
  Service-->>UI: Lista actualizada
  UI-->>Admin: Listado refrescado
```

### 5.6 CRUD de Marcas

```mermaid
sequenceDiagram
  autonumber
  actor Admin
  participant UI as crud-brands.js
  participant Service as brandsService
  participant DB as Firestore (brands)

  Admin->>UI: Completa el formulario de marca/categoría
  UI->>Service: createBrand() / updateBrand() / deleteBrand()
  Service->>DB: addDoc / updateDoc / deleteDoc en "brands"
  DB-->>Service: Confirmación de escritura
  Service-->>UI: Marcas actualizadas
  UI-->>Admin: Tabla refrescada y confirmación
```

### 5.7 CRUD de Clientes

```mermaid
sequenceDiagram
  autonumber
  actor Admin
  participant UI as crud-clients.js
  participant Service as usersService
  participant Auth2 as Firebase Auth (app secundaria)
  participant DB as Firestore (users)

  Admin->>UI: Consulta, crea o edita un cliente
  alt Crear cliente
    UI->>Service: createUser(datos)
    Service->>Auth2: Crea la cuenta sin cerrar la sesión del admin
    Auth2-->>Service: uid
    Service->>DB: setDoc(users/uid)
  else Editar, activar o desactivar
    UI->>Service: updateUser(id, datos)
    Service->>DB: updateDoc(users/id)
  end
  DB-->>Service: Confirmación
  Service-->>UI: Lista de clientes actualizada
  UI-->>Admin: Datos actualizados en pantalla
```

### 5.8 Proceso de compra

```mermaid
sequenceDiagram
  autonumber
  actor Cliente
  participant UI as cart.js
  participant Auth as Firebase Auth
  participant Service as orderService
  participant DB as Firestore
  participant Notif as notificationService

  Cliente->>UI: Agrega productos al carrito y presiona "Pagar"
  UI->>Auth: Verifica sesión activa
  Auth-->>UI: Usuario confirmado
  UI->>Notif: ensureNotifications() (solicita permiso)
  UI->>Service: createOrder(carrito, datos de envío)
  Service->>DB: runTransaction()
  DB-->>Service: Lee stock de cada producto y talla
  alt Stock suficiente
    Service->>DB: Descuenta el stock y crea el documento en "orders"
    DB-->>Service: Transacción exitosa
    Service-->>UI: Orden creada
    UI->>Notif: notifyOrderCreated(orden)
    UI-->>Cliente: Muestra el recibo digital y la notificación
  else Stock insuficiente
    DB-->>Service: Transacción abortada
    Service-->>UI: Error de stock
    UI-->>Cliente: Mensaje indicando el producto sin existencias
  end
```

### 5.9 Recibos e historial

```mermaid
sequenceDiagram
  autonumber
  actor Cliente
  participant UI as receipt.js
  participant Service as orderService
  participant DB as Firestore (orders)

  Cliente->>UI: Abre "Mis recibos"
  UI->>Service: listOrders()
  Service->>DB: Consulta orders where userId == uid
  DB-->>Service: Órdenes del cliente
  Service-->>UI: Lista ordenada por fecha
  UI-->>Cliente: Detalle de la orden seleccionada e historial
```

### 5.10 Reseñas con foto

```mermaid
sequenceDiagram
  autonumber
  actor Cliente
  participant UI as Detalle de producto
  participant Upload as uploadService
  participant SB as Supabase Storage
  participant Service as reviewsService
  participant DB as Firestore (reviews)

  Cliente->>UI: Escribe la reseña, califica y adjunta foto
  opt Foto adjunta
    UI->>Upload: uploadImage(file, "reviews/...")
    Upload->>SB: Sube la imagen
    SB-->>Upload: URL pública
    Upload-->>UI: URL
  end
  UI->>Service: saveReview(datos)
  Service->>DB: setDoc(reviews/uid_productId)
  DB-->>Service: Confirmación
  Service-->>UI: Reseña guardada
  UI-->>Cliente: Reseña visible y notificación
```

### 5.11 Reportes y exportación a PDF

```mermaid
sequenceDiagram
  autonumber
  actor Admin
  participant UI as reports.html (reportsBase.js / reports.js)
  participant Service as reportService
  participant DB as Firestore
  participant PDF as jsPDF + autotable

  Admin->>UI: Elige la pestaña (Ventas, Inventario o Stock bajo) y los filtros
  UI->>Service: getInventoryReport() / getLowStockReport(umbral) / órdenes
  Service->>DB: Consulta "products" u "orders"
  DB-->>Service: Registros
  Service-->>UI: Datos con totales
  UI-->>Admin: Tabla e indicadores en pantalla
  Admin->>UI: Presiona "Exportar PDF"
  UI->>PDF: Genera el documento con encabezado, tabla y totales
  PDF-->>Admin: Descarga el archivo .pdf
```

### 5.12 Notificaciones

```mermaid
sequenceDiagram
  autonumber
  actor Usuario
  participant UI as Página (perfil, carrito o panel admin)
  participant Notif as notificationService
  participant SW as Service Worker
  participant FCM as Firebase Cloud Messaging
  participant DB as Firestore

  Usuario->>UI: Activa las notificaciones o realiza una acción
  UI->>Notif: enableNotifications()
  Notif->>Usuario: Solicita permiso del navegador
  Usuario-->>Notif: Permiso concedido
  Notif->>SW: Registra firebase-messaging-sw.js
  Notif->>FCM: getToken(VAPID)
  FCM-->>Notif: Token del dispositivo
  Notif->>DB: Guarda fcmToken en users/uid
  UI->>Notif: notify(título, mensaje) por compra, reseña o bienvenida
  Notif->>SW: showNotification()
  SW-->>Usuario: Muestra la notificación
  Note over UI,DB: En el panel admin, onSnapshot sobre "orders" dispara el aviso de nueva orden y getLowStockReport() el aviso de stock bajo.
```

---

## 6. Despliegue

```bash
npm install
npm run build
firebase deploy --only hosting,firestore:rules
```

Las reglas de seguridad de Firestore están en `firebase/firestore.rules`. Solo los administradores pueden modificar el catálogo y los usuarios. Los clientes solo pueden editar su propio perfil, descontar stock al comprar y crear órdenes y reseñas propias.

---

## 7. Conclusiones

### 7.1 Logro de objetivos

Se implementó la plataforma **Surf & Skate Shop** con autenticación (correo y Google), perfiles con foto y roles diferenciados, los cuatro mantenimientos CRUD, el proceso de compra con una transacción que descuenta el stock por talla, el historial de recibos, tres reportes exportables a PDF y notificaciones. Las imágenes se almacenan en Supabase Storage y el sitio está publicado en Firebase Hosting. Cada flujo está documentado con diagramas de secuencia en Mermaid.

### 7.2 ¿Qué quedó pendiente por finalizar?

- Las notificaciones se generan desde el navegador. No hay envío push desde servidor con Cloud Functions, por ejemplo al cambiar el estado de una orden. No se hizo porque requiere el plan Blaze y más tiempo del disponible.
- El pago es simulado y no hay pasarela real.
- Las imágenes viven en Supabase en lugar de Firebase Storage. Los permisos del bucket son abiertos para lectura y escritura y deberían restringirse.
- Faltan pruebas automatizadas, incluida la compra simultánea de las últimas unidades de un producto.
- Los reportes consultan toda la colección en el cliente, lo cual no escala a un catálogo muy grande.

### 7.3 Pasos para dar continuidad al proyecto

1. Integrar una pasarela de pagos real (Stripe o SINPE Móvil) antes de registrar la orden.
2. Enviar notificaciones push desde Cloud Functions ante cambios de estado de la orden y agregar seguimiento logístico para el cliente.
3. Restringir las políticas de Supabase Storage con autenticación, o migrar los archivos a Firebase Storage para unificar la plataforma.
4. Agregar un panel de analítica histórica (ventas mensuales, rotación de inventario, productos más vendidos), apoyado en agregados precalculados en Firestore.
5. Incorporar pruebas automatizadas de reglas de seguridad y de flujos críticos.

### 7.4 Valoración de Firebase frente a bases de datos relacionales (MySQL / SQL Server)

Firebase reúne en una sola plataforma la autenticación, la base de datos, el hosting y las notificaciones. Eso permitió construir y publicar la aplicación sin programar ni mantener un servidor propio.

- **Ventajas:**
  - Autenticación lista, con correo y Google.
  - Reglas de seguridad declarativas por colección y por rol.
  - Transacciones atómicas, que se usaron para descontar stock sin sobreventa.
  - Sincronización en tiempo real (`onSnapshot`), usada en las alertas del administrador.
  - Escalabilidad administrada y despliegue con un solo comando.
- **Desventajas frente a MySQL / SQL Server:**
  - No hay `JOIN`, agrupaciones ni subconsultas, por lo que los reportes se calculan en el cliente.
  - Hay que desnormalizar datos (por ejemplo, copiar nombre y precio del producto dentro de cada orden).
  - El costo depende de las lecturas y escrituras, y un reporte mal diseñado puede consumir muchas cuotas.
  - Las reglas de seguridad son la única barrera de integridad, ya que no hay llaves foráneas ni restricciones.
  - Existe dependencia del proveedor (_vendor lock-in_), y migrar a otro motor implica reescribir la capa de servicios.
- **Supabase Storage frente a Firebase Storage:** se eligió Supabase porque su plan gratuito permite guardar imágenes sin habilitar facturación. Como las imágenes se centralizaron en `uploadService.js`, cambiar de proveedor requiere modificar una sola constante (`STORAGE_PROVIDER`). La contrapartida es depender de dos plataformas.

Para un catálogo con reportes analíticos complejos, un motor relacional sigue siendo más adecuado. Para una tienda con autenticación, catálogo y carrito que debía publicarse rápido, Firebase fue una buena elección.
