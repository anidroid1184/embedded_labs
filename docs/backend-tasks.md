This file is a guide about what i have to change or fix about backend service of embedded labs.

## Routers
We are using the v1 version.

### health.py
- General: 
  - Define a clear Response schema for health checks.
  - encontrar otra forma de consultar si los servicios estan listos mas segura.

### lessons.py
- General
  - Document the schemas used correctly.
  - Change 'loc'for 'lenguage' variable name.
  - Use Optional for typing hints.
  - migrate the query logic to use sqlmodel.
  - migrate the query logic for a service files.

- /lessons:
  - This endpoint have to change sqlalchemy to sqlmodel.
  - variable names have to be more understandable.
  - LessonSummary schema have to be more strict.
  - we need a service for lessons for bussiness logic.
- /lessons/{slug}:
  - Is more readble put "lesson_id" than "slug".
  - LessonDetail and LessonSummary have to inherit from a common base schema.

### progress.py
- General:
  - Usar las varaibles de entorno desde .env.
  - Los headers deberian tener su propio script
  - __parser__guest, _load_items, _attach_guest_headers deberian estar en un archivo de servicios.
  - Las cookies por seguridad tambien deberian estar en un archivo de servicios.
  - Archivo demasiado largo
  - Los endpoints deberian de tener sercvicios especificos.