# 🛡️ IAM Graph Master
**Advanced AWS IAM Policy Visualizer & Security Auditor**

IAM Graph Master es una extensión de navegador de código abierto diseñada para arquitectos Cloud y profesionales de DevOps. Permite transformar políticas JSON de AWS IAM complejas en diagramas de flujo interactivos, facilitando la identificación de permisos excesivos y brechas de seguridad.

## 🚀 Características Principales
* **Visualización Dinámica**: Convierte sentencias JSON en grafos dirigidos usando React Flow.
* **Análisis de Riesgo**: Algoritmo local que resalta permisos peligrosos (Wildcards, AdminAccess).
* **Privacy First**: Todo el procesamiento ocurre localmente en el navegador. No se envían datos a servidores externos.
* **BYOK (Bring Your Own Key)**: Integración opcional con IA para auditorías profundas de seguridad.

### ☁️ Salesforce Intelligence
* **Flow Metadata Auditor**: Analiza archivos `.flow-meta.xml` para detectar antipatrones de diseño.
* **Governor Limits Guard**: Identifica visualmente posibles violaciones a los límites de ejecución de Salesforce.

## 🛠️ Stack Tecnológico
* [Plasmo Framework](https://docs.plasmo.com/) - Extensión de navegador de última generación.
* [React](https://reactjs.org/) - Interfaz de usuario declarativa.
* [React Flow](https://reactflow.dev/) - Biblioteca para diagramas interactivos.
* [Lucide React](https://lucide.dev/) - Iconografía técnica.

## 📦 Instalación para Desarrolladores
1. Clona el repositorio: `git clone https://github.com/tu-usuario/iam-graph-master`
2. Instala dependencias: `pnpm install`
3. Inicia en modo desarrollo: `pnpm dev`
4. Carga la carpeta `build/chrome-mv3-dev` en Chrome (Extensiones > Load Unpacked).

---
Desarrollado con enfoque en seguridad y eficiencia por **Daniel Martinez Garcia - danirl_mg_nn@hotmail.com**.