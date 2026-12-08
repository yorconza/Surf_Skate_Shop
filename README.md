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

---

## 1. Descripción del problema
El proyecto consiste en desarrollar una aplicación web de comercio electrónico enfocada en una tienda de **Surf & Skate Shop** (tablas, indumentaria, calzado y marcas/categorías), integrando los servicios de **Google Firebase** para autenticación, base de datos no relacional, almacenamiento de archivos, hosting y notificaciones. La solución permite gestionar el catálogo y los usuarios, realizar compras con descuento de inventario y generar consultas y reportes exportables a PDF.

---

## 2. Objetivos
1. Implementar una aplicación web para la tienda Surf & Skate utilizando Google Firebase (Authentication, Firestore, Storage, Hosting y Notifications).
2. Desarrollar la gestión de usuarios y perfiles, los cuatro mantenimientos base (CRUDs) y el proceso principal de compra con actualización de inventario.
3. Construir las consultas y reportes en pantalla con exportación a PDF y documentar el sistema con diagramas de secuencia UML en Mermaid y conclusiones técnicas.

---

## 3. Tecnologías utilizadas
- **Frontend:** HTML5, CSS3 (Bootstrap 5 y hojas de estilo propias) y JavaScript (ES Modules con Vite).
- **Entorno de desarrollo:** Node.js.
- **Plataforma en la nube:** Google Firebase (Authentication, Firestore DB, Storage, Hosting y Cloud Messaging / FCM).
- **Control de versiones:** Git y GitHub.

---

## 4. Módulos del sistema
- **Usuarios y perfiles:** Creación de cuenta (correo/contraseña y método adicional como Google), inicio de sesión, edición de perfil con fotografía y validación de sesión según rol (Cliente o Administrador).
- **Mantenimientos base (4 CRUDs):**
  1. Tablas (Surf & Skate).
  2. Ropa y Calzado.
  3. Marcas / Categorías.
  4. Gestión de Clientes.
- **Proceso principal:** Carrito de compras, registro de orden, descuento de stock, visualización del recibo digital y notificación.
- **Consultas y reportes (.PDF):** Dos consultas/reportes sobre datos base (catálogo filtrado y stock bajo) y un reporte sobre órdenes/ventas, todos visibles en pantalla y exportables a `.pdf`.
- **Acerca de:** Información del equipo de trabajo, tecnologías aplicadas y detalles del producto final.

---

## 5. Diagramas de secuencia UML 

### 5.1 Proceso principal (Carrito, orden y descuento de stock)
```mermaid
sequenceDiagram
  autonumber
  actor Cliente
  participant Frontend
  participant Auth as Firebase Auth
  participant DB as Firestore DB
  participant Storage as Firebase Storage

  Cliente->>Frontend: Agrega productos al Carrito y procede al Checkout
  Frontend->>Auth: Verifica token y sesión del usuario activo
  Auth-->>Frontend: Sesión Válida / Usuario Confirmado
  Frontend->>DB: Registra la orden de compra en la colección "orders"
  Frontend->>DB: Ejecuta transacción para descontar Stock en "products"
  DB-->>Frontend: Transacción Exitosa / Orden Creada
  Frontend->>Storage: (Opcional) Guarda comprobante digital
  Frontend-->>Cliente: Muestra recibo digital y dispara Notificación de Confirmación
