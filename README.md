# AnalitycManager

A lightweight shared application for managing groups, aliases, and identifiers.

## Technology

- HTML5, CSS3, and Vanilla JavaScript ES modules
- Firebase Authentication
- Cloud Firestore
- Official Firebase Web SDK

## Project Structure

```text
AnalitycManager/
├── AGENTS.md
├── PROJECT_PROMPT.md
├── CODE_REVIEW.md
├── README.md
├── firebase.json
├── firestore.rules
├── package.json
├── package-lock.json
├── tests/
│   ├── auth-errors.test.mjs
│   ├── audit.test.mjs
│   ├── data-config.test.mjs
│   ├── firestore-rules.test.mjs
│   ├── firebase-config.test.mjs
│   ├── identifier-ids.test.mjs
│   ├── search.test.mjs
│   └── validation.test.mjs
└── web/
    ├── index.html
    ├── css/styles.css
    └── js/
        ├── app.js
        ├── auth.js
        ├── auth-errors.mjs
        ├── data.js
        ├── firebase-api-key.example.mjs
        ├── firebase-api-key.mjs   (git-ignored, created locally)
        ├── firebase-config.mjs
        ├── firebase.js
        ├── search.mjs
        ├── ui.js
        └── validation.mjs
```

## Development Status

The web application supports group and alias management, identifier links, and relationship browsing in Alias → Identifiers and Identifier → Aliases modes. Both modes support an All groups default, group filtering, and case-insensitive partial search across group, alias, and identifier values. Clicking an ID value copies it to the clipboard and shows a short "Скопійовано в буфер" toast in the bottom-right corner; in Identifier → Aliases mode the click also selects that ID. Alias names are not copied on click. Hovering an ID or alias shows its creation date as a tooltip (not shown on touch devices). The sidebar lists every group as a navigation item with its alias count, preceded by "Усі підрозділи" (the default) and followed by an "Додати підрозділ" button; selecting a group filters both display modes to that group, and the selected group can be renamed from the page heading. "Історія змін" is placed at the bottom of the sidebar, separated from the group list. The "Додати" button above the list adds an alias (in Identifier → Aliases mode with an ID selected, it links an existing or new alias to that ID); each alias row has a compact "+" button next to its menu that opens the "Додати ID" dialog with a single ID input. An entered value that already exists is reused; if it is already linked to that alias, or is empty, the error is shown inside the dialog. The main area contains a full-width relationship list with contextual menus and dialogs, and the app has light and dark themes. The selected theme is saved in local storage; first visits follow the system preference. Identifiers can be reused across aliases and unlinked without deleting the global identifier. Identifier values are stored as exact strings. Their document IDs are lowercase SHA-256 hex digests of the UTF-8 value; link IDs are SHA-256 digests of the UTF-8 string `${aliasId}\0${identifierId}`. Other clients must use the same algorithm to share records. Names are trimmed and checked case-insensitively within their required scope. Duplicate name checks read existing documents before writing, so concurrent clients can still race because the schema has no unique-name index. Firebase Auth, guarded initialization, and the responsive interface remain in place. Firebase authentication and Firestore connectivity have not been verified against a real project.

Groups, aliases, and global identifiers cannot be deleted. A user can remove an alias-identifier relationship; this deletes only the link document and intentionally leaves the identifier record available for reuse. There is no automatic cleanup of unused identifiers.

## Requirements

- Modern web browser with ES module support.
- Firebase project with Email/Password Authentication enabled.
- Cloud Firestore database.
- A local HTTP server; do not open `index.html` with `file://`.

## Firebase Setup

The Firebase web app configuration is in `web/js/firebase-config.mjs`, except the Web API key. The key is kept in `web/js/firebase-api-key.mjs`, which is listed in `.gitignore` and must not be committed. To set it up, copy `web/js/firebase-api-key.example.mjs` to `web/js/firebase-api-key.mjs` and set `API_KEY` to the Web API key from Firebase Console → Project settings → General → Your apps. If the file is missing or `API_KEY` is empty, the app shows "Не знайдено ключ API_KEY"; if the key does not match the Firebase Web API key format (`AIza` followed by 35 characters), it shows an invalid-format error naming the file. In either case, and when other configuration values are placeholders, the app keeps both login and application views hidden. The Web API key is visible to every browser that loads the app, so access is protected by Firestore Security Rules and by restricting the key (HTTP referrers and allowed APIs) in Google Cloud Console, not by hiding it. Firestore reads and writes also stop with a configuration error before any Firestore operation. The web app configuration is not a service account credential. Never add Firebase Admin credentials or private keys to this client application.

Create authorized user accounts in Firebase Authentication; public registration is not provided. `firebase.json` points Firebase CLI to `firestore.rules`. The rules require authentication, validate fields and timestamps for groups, aliases, identifiers, links, and audit events, and check alias/group and link/record references. Audit events can be read and created by authenticated users when the actor matches the authenticated UID; updates and deletes are denied. Deletes are denied for groups, aliases, and identifiers; authenticated users can delete relationship documents only. Rules deployment and real-project behavior have not been verified.

## Історія змін і мова інтерфейсу

Інтерфейс локалізовано українською. Розділ **Історія змін** показує новіші події першими; події показуються повним хронологічним списком без фільтрів. Дата створення ID або псевдоніма показується у підказці при наведенні курсора на його текст. Нові події записуються в `auditEvents` в одній транзакції з відповідною зміною даних. Старі записи не заповнюються вигаданою історією.

Перед використанням запису змін потрібно розгорнути `firestore.rules` у відповідному Firebase-проєкті й перевірити їх там. Розгортання правил не виконується автоматично. Якщо правила ще не містять доступу до `auditEvents`, зміна даних завершується помилкою, щоб не зберігати її без події аудиту. Читання основних даних залишається доступним, а екран історії покаже помилку доступу.

## Firestore Rules Testing

Install development dependencies with `npm install`. Run logic tests with `npm test`, emulator rules tests with `npm run test:rules`, or both with `npm run test:all`. The Firestore Emulator Suite uses the `firestore.rules` file configured in `firebase.json` and the non-production `demo-analitycmanager` project ID. Java 21 or later and Firebase CLI access to download the emulator are required. These tests run locally and do not deploy rules to Firebase production.

## Local Checks

Check JavaScript syntax with `node --check` for each file in `web/js/` and `tests/`. Emulator tests exercise the local rules, but do not verify Firebase connectivity or deployed production rules.

## Running Locally

Serve the repository with an IDE-supported local server or another simple static HTTP server and open `web/index.html` through that server.

## Development Plan

1. Complete and verify the Phase 1 foundation after Firebase configuration is supplied.
2. Implement group, alias, identifier, and alias-identifier link management.
3. Implemented display modes, group filtering, search, and clipboard actions.
4. Complete reliability work, tests, documentation, and Firestore Rules verification.
5. Evaluate the JavaFX client separately after the web application is stable.
