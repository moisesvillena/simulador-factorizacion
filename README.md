# Simulador de Factorización y Productos Notables (UDR)

Simulador interactivo para Matemática Básica con:
- **Guía Teórica** y **Guía de Casos** consultable en todo momento.
- **18 plantillas paramétricas 100% aleatorias** cubriendo productos notables, factor común, agrupación, diferencia de cuadrados, trinomio cuadrado perfecto, trinomios $x^2+bx+c$ y $ax^2+bx+c$, suma/diferencia de cubos y completar espacios en identidades.
- **Examen Final seguro (anti-F12)** con Google Apps Script: califica en el servidor, guarda en Google Sheets y envía un **informe oficial en PDF compilado con LaTeX** a `mvillenam@udr.edu.ec`.

## Activar el servidor (Google Apps Script)
1. Abre [script.google.com](https://script.google.com) y crea un proyecto nuevo (`Simulador Factorización`).
2. Copia todo el contenido de `backend/google-apps-script/Code.gs` y pégalo en el editor.
3. Haz clic en **Implementar → Nueva implementación → Aplicación web**:
   - **Ejecutar como:** Yo
   - **Quién tiene acceso:** Cualquier persona
4. Copia la URL terminada en `/exec` y pégala en `config.js` en el campo `backendUrl`.
