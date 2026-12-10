# SuperInventario

App web per gestire i propri inventari: più inventari, categorie colorate, oggetti con foto, quantità, prezzo e note, ricerca, scanner di codici a barre, esportazione PDF e tema chiaro/scuro. Ogni utente ha il proprio account.

- **Frontend**: React 19, Tailwind CSS, shadcn/ui (cartella `frontend/`)
- **Backend**: FastAPI + MongoDB (cartella `backend/`)
- **Login**: email e password, token JWT valido 7 giorni
- **Foto**: compresse nel browser e salvate in MongoDB

## Avvio in locale

Servono Node.js 18+, Python 3.11+ e un database MongoDB (installato in locale oppure gratuito su [MongoDB Atlas](https://www.mongodb.com/atlas)).

### 1. Backend

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
```

Apri `backend/.env` e compila `MONGO_URL` e `JWT_SECRET`. Per generare `JWT_SECRET`:

```bash
python3 -c "import secrets; print(secrets.token_hex(32))"
```

Poi avvia il server:

```bash
uvicorn server:app --reload --port 8001
```

La documentazione delle API è su http://localhost:8001/docs.

### 2. Frontend

In un altro terminale:

```bash
cd frontend
cp .env.example .env
npm install
npm start
```

L'app si apre su http://localhost:3000.

### 3. Test delle API

Con il backend acceso:

```bash
pip install requests
API_URL=http://localhost:8001/api python backend_test.py
```

## Pubblicazione online

1. **Database**: crea un cluster gratuito su MongoDB Atlas e copia la stringa di connessione.
2. **Backend** (per esempio Render o Railway): cartella `backend`, comando di avvio `uvicorn server:app --host 0.0.0.0 --port $PORT`, e imposta le variabili `MONGO_URL`, `DB_NAME`, `JWT_SECRET` e `CORS_ORIGINS` (l'indirizzo del frontend).
3. **Frontend** (per esempio Vercel o Netlify): cartella `frontend`, comando di build `npm run build`, cartella di output `build`, e imposta `REACT_APP_BACKEND_URL` con l'indirizzo del backend. Essendo un'app a pagina singola, configura il rewrite di tutte le rotte verso `index.html`.

## Note

- Non caricare mai i file `.env` su GitHub: sono già esclusi da `.gitignore`.
- Le foto salvate in MongoDB fanno crescere il database in fretta. Per molti oggetti conviene spostarle su uno storage esterno (per esempio Cloudinary o S3).
- Requisiti di prodotto e backlog: [`memory/PRD.md`](memory/PRD.md).
