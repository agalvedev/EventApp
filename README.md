EventApp – Aplicación de gestión y compra de entradas

1.  Descripción del proyecto

EventApp es una aplicación móvil desarrollada con React Native y Expo que permite a los usuarios registrarse, iniciar sesión y comprar entradas para distintos eventos.
La aplicación se comunica con un backend propio mediante una API REST, encargada de la autenticación y la gestión de datos almacenados en MongoDB.

El proyecto se ha desarrollado siguiendo una arquitectura clara cliente-servidor.

2. Arquitectura del proyecto

La aplicación sigue una arquitectura cliente-servidor basada en API REST:

Frontend (React Native + Expo)
Gestiona la interfaz, la navegación entre pantallas y la interacción del usuario.

Backend (Node.js + Express)
Expone endpoints REST que procesan las peticiones HTTP del frontend.

Base de datos (MongoDB)
Almacena usuarios, eventos y tickets.

El frontend realiza peticiones HTTP a los endpoints de la API, que consultan la base de datos y devuelven la información necesaria.

Durante el desarrollo, el backend se ejecuta en un servidor local.

3. Autenticación

La autenticación se basa en JSON Web Tokens (JWT):

El usuario se registra o inicia sesión.

El backend valida las credenciales.

Se genera un token.

El token se devuelve al frontend.

El token se guarda en AsyncStorage para mantener la sesión activa.

Este token se envía en futuras peticiones para identificar al usuario autenticado.

4. Base de datos (MongoDB)

La base de datos está organizada en colecciones:

users

email

password

name

events

title

description

date

price

availableTickets

tickets

userId

eventId

quantity

purchaseDate

Cada ticket queda asociado a un usuario mediante su userId.

5. Diseño

El diseño de la aplicación sigue una línea visual coherente, con:

Paleta de colores definida

Uso de colores neutros para fondos

Color principal para acciones y elementos destacados

Tipografía limpia y legible

El objetivo es una interfaz clara, sencilla e intuitiva.

6. Tecnologías utilizadas
Frontend

React Native

Expo

React Navigation

AsyncStorage

Backend

Node.js

Express

JSON Web Token (JWT)

Base de datos

MongoDB

8. Ejecución del proyecto

 -npm install en las carpetas frontend y backend del proyecto para instalar todas las dependencias utilizadas
 -ejecutar dentro de la carpeta backend el comando node server.js para iniciar la conexión a la base de datos
 -ejecutar dentro de la carpeta frontend el comando expo start -c para lanzar expo y asi comenzar la conexión con el emulador utilizado en android studio


9. Futuras mejoras


Pasarela de pago real

Notificaciones push

Panel de administración más avanzado

Mayor escalabilidad y uso real

Disponibilidad en play store

ENLACE A VÍDEO

https://youtu.be/FNvW5qyngwU

