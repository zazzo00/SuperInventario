# Inventario App - PRD

## Problem Statement
App personalizzata di inventario con gestione multi-inventario, categorie, oggetti con foto, login e dark/light mode.

## Architecture
- **Frontend**: React 19 + Tailwind CSS + Shadcn UI
- **Backend**: FastAPI + MongoDB (Motor async driver)
- **Auth**: JWT tokens (7 days expiry)
- **Storage**: Photo as Base64 in MongoDB

## User Personas
- **Primary**: Utente individuale che vuole organizzare i propri oggetti in inventari categorizzati

## Core Requirements (Static)
1. Multi-inventario: creazione, modifica, eliminazione
2. Categorie per inventario con colori personalizzati
3. Oggetti con: nome, foto, descrizione, quantità, prezzo, note
4. Upload foto da fotocamera o file
5. Login/Register con email e password
6. Toggle dark/light mode
7. Dashboard con statistiche totali

## What's Been Implemented (2026-03-01)
- [x] Backend completo con tutti gli endpoint CRUD
- [x] Autenticazione JWT
- [x] Frontend completo con tutte le pagine
- [x] Upload foto (fotocamera + file)
- [x] Dark/Light mode toggle
- [x] Dashboard con statistiche
- [x] Filtro oggetti per categoria
- [x] Responsive design (mobile-first)
- [x] Interfaccia in italiano

## Prioritized Backlog

### P0 (Completed)
- [x] CRUD Inventari
- [x] CRUD Categorie
- [x] CRUD Oggetti
- [x] Auth system
- [x] Theme toggle

### P1 (Future)
- [ ] Ricerca oggetti per nome
- [ ] Export inventario (CSV/PDF)
- [ ] Compressione immagini lato client

### P2 (Nice to have)
- [ ] Barcode scanner
- [ ] Notifiche per scadenza prodotti
- [ ] Condivisione inventario con altri utenti

## Next Tasks
1. Aggiungere ricerca globale oggetti
2. Implementare export CSV
3. Ottimizzare dimensione immagini
