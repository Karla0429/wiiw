# Wiiw

Wiiw es una aplicación social de lectura y escritura. Permite crear historias por capítulos, publicarlas para que otras personas las lean y recibir interacciones de la comunidad, como likes, comentarios y guardados.

## Explicación breve para una presentación

> Wiiw conecta a lectores y escritores en un mismo espacio. Cada usuario puede crear una historia, agregar personajes y capítulos, publicar su obra y compartirla con otros lectores. La aplicación también permite descubrir historias, leerlas, comentarlas, darles like y guardarlas. El frontend está construido con Expo y React Native, mientras que Supabase ofrece los servicios de autenticación, base de datos y almacenamiento. La versión web se exporta como sitio estático y se publica en Vercel.

## Funcionalidades principales

- Registro e inicio de sesión con correo y contraseña.
- Creación y edición de historias con descripción, género, idioma, audiencia, personajes y portada.
- Administración de capítulos: crear, editar y publicar capítulos asociados a una historia.
- Publicación de historias y exploración del catálogo.
- Búsqueda y lectura de historias.
- Likes, comentarios y guardado de historias.
- Perfil con las historias propias y el resumen de interacciones recibidas.
- Preferencias de lectura y tema claro u oscuro.

## Arquitectura

```text
Lector o escritor
       │
       ▼
Frontend web (Expo / React Native Web)
       │  Supabase JS client + sesión del usuario
       ├────────► Supabase Auth
       ├────────► Supabase Database (PostgreSQL)
       └────────► Supabase Storage

Vercel publica el frontend web estático.
Supabase es el backend administrado; no hay un servidor Express/Node propio.
```

### Frontend

El proyecto está en [`frontend/`](frontend/). Está desarrollado con Expo, React y React Native; `react-native-web` permite reutilizar las pantallas en el navegador. La navegación y las pantallas principales están en:

- [`frontend/App.js`](frontend/App.js): proveedores de contexto y navegación principal.
- [`frontend/src/screens/`](frontend/src/screens/): inicio, búsqueda, perfil, actividad, editor de historias, capítulos y lector.
- [`frontend/src/app/AuthScreen.js`](frontend/src/app/AuthScreen.js): registro e inicio de sesión.
- [`frontend/src/services/`](frontend/src/services/): acceso a funciones compartidas como la carga de imágenes y la actividad de historias.
- [`frontend/src/config/supabase.js`](frontend/src/config/supabase.js): creación del cliente de Supabase y almacenamiento de sesión.
- [`frontend/src/context/`](frontend/src/context/): tema y preferencias del lector.

La sesión web se guarda con AsyncStorage y la sesión móvil con Expo SecureStore.

### Backend y datos

Los archivos de [`backend/SQL/`](backend/SQL/) contienen la configuración y las operaciones SQL de la base de datos. El backend en producción es Supabase, que proporciona:

- **Auth:** identidad y sesiones de los usuarios.
- **PostgreSQL:** perfiles, historias, capítulos, likes, comentarios, guardados e ideas.
- **Storage:** imágenes de portadas y avatares, en los buckets `covers` y `avatars`.
- **Row Level Security (RLS):** políticas que limitan qué filas puede leer o modificar cada sesión.

El cliente web y móvil se conecta directamente a Supabase mediante `@supabase/supabase-js`. Las políticas RLS son parte esencial de la seguridad: por ejemplo, un usuario solo puede modificar sus propias historias, y la lectura pública se limita al contenido publicado. La clave `anon` configurada en el cliente es una clave pública de aplicación; nunca se debe poner una clave `service_role` en el frontend.

### Cómo se construyó técnicamente

1. Se organizó la interfaz como pantallas y componentes React Native, con React Navigation para moverse entre inicio, búsqueda, creación, perfil y lectura.
2. Se definió en PostgreSQL el modelo relacional para usuarios, historias, capítulos e interacciones. Los cambios del esquema y las políticas se guardan como archivos SQL en `backend/SQL/`.
3. Se conectó el frontend con Supabase usando un cliente compartido. Las operaciones de datos se realizan desde la aplicación y Supabase aplica las políticas RLS en cada solicitud.
4. Se integró Supabase Storage para las imágenes y se adaptaron las pantallas a web con React Native Web.
5. Se exportó la aplicación como archivos web estáticos y se configuró Vercel para servirlos; los datos continúan alojados en Supabase.

### Modelo de datos resumido

| Tabla | Propósito |
| --- | --- |
| `profiles` | Datos públicos del perfil; se relaciona con `auth.users`. |
| `stories` | Metadatos de historias y su autor/estado de publicación. |
| `chapters` | Texto y orden de capítulos; cada capítulo pertenece a una historia. |
| `likes` | Likes de usuarios a historias o ideas. |
| `comments` | Comentarios asociados a historias, capítulos o ideas. |
| `saved_items` | Historias o ideas guardadas por los usuarios. |
| `ideas` | Ideas compartidas en la aplicación. |

Las relaciones de historias y capítulos usan eliminación en cascada para borrar sus datos dependientes cuando se elimina el registro padre.

## Cómo se organiza el contenido

1. El usuario inicia sesión y obtiene una sesión de Supabase Auth.
2. Al crear una historia, la aplicación guarda sus metadatos en `stories` con el usuario como autor.
3. Los capítulos se guardan en `chapters` y se relacionan mediante `story_id`.
4. El autor publica la historia; las historias publicadas aparecen en el catálogo.
5. Otros usuarios leen, comentan, dan like o guardan la historia.
6. El perfil y la pantalla Actividad consultan las interacciones recibidas en las historias del autor.

## Configuración de Supabase

1. Crear o seleccionar el proyecto de Supabase.
2. Abrir **SQL Editor** y ejecutar [`backend/SQL/20261031_optimize_schema.sql`](backend/SQL/20261031_optimize_schema.sql). Este script alinea el esquema, define políticas RLS y prepara los buckets usados por la aplicación.
3. Para que el autor pueda ver quién guardó sus historias, ejecutar también [`backend/SQL/20261203_story_engagement_rls.sql`](backend/SQL/20261203_story_engagement_rls.sql).
4. Si se usa confirmación de correo, configurar en Supabase Auth la URL del sitio publicado en Vercel y las URL de redirección permitidas.

Otros archivos útiles:

- [`backend/SQL/20261031_diagnose.sql`](backend/SQL/20261031_diagnose.sql): consultas de diagnóstico y conteo; no modifica datos.
- [`backend/SQL/20261203_clear_all_stories.sql`](backend/SQL/20261203_clear_all_stories.sql): **operación destructiva** que borra todas las historias y sus registros dependientes. No se debe ejecutar como parte de una instalación normal.

## Ejecutar y validar localmente

El `package.json` está en `frontend/`, no en la raíz del repositorio. Ejecuta los comandos de npm desde esa carpeta:

```powershell
Set-Location .\frontend
npm ci
npm run web
```

Para validar el código y generar la versión web:

```powershell
npm run lint
npx expo export --platform web
```

La exportación web genera el sitio estático en `frontend/dist/`. Esa carpeta es un artefacto de compilación y no se mantiene en Git. Para desarrollo móvil también existen los comandos `npm run android` y `npm run ios`; el perfil APK está definido en [`frontend/eas.json`](frontend/eas.json).

## Publicación web en Vercel

La aplicación se sirve como frontend estático en Vercel; la base de datos, autenticación e imágenes continúan en Supabase. No se despliega `backend/` como servidor web.

El sitio publicado es [wiiw-frontend.vercel.app](https://wiiw-frontend.vercel.app).

1. Subir el repositorio a GitHub e importarlo en Vercel.
2. En la configuración del proyecto, indicar `frontend` como **Root Directory**.
3. Usar `npm ci` como instalación de dependencias.
4. Configurar el comando de compilación:

   ```text
   npx expo export --platform web
   ```

5. Configurar `dist` como **Output Directory**.
6. Desplegar. Vercel genera una URL de producción y puede crear despliegues de vista previa para otras ramas o cambios.

La configuración actual de Supabase está en el código del cliente, por lo que este proyecto no requiere variables de entorno de Supabase en Vercel tal como está escrito. Si se migra esa configuración a variables `EXPO_PUBLIC_*`, también deberán configurarse en Vercel y volver a compilar el sitio. Nunca se debe exponer una clave privada o `service_role` al navegador.

## Tecnologías

- Expo SDK 58, React 19 y React Native 0.88.
- React Native Web para la interfaz de navegador.
- React Navigation para navegación por pestañas y pantallas.
- Supabase JS para Auth, PostgreSQL y Storage.
- Vercel para alojar la exportación web estática.
