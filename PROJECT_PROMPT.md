# AnalitycManager — Project Specification

## 1. Project Overview

Build a lightweight application called AnalitycManager.

The application is intended for a small group of moderators/analysts who need to manage groups, aliases, and identifiers and quickly find relationships between them.

The project will eventually have two clients:

1. Web application — HTML, CSS, Vanilla JavaScript.
2. Windows desktop application — JavaFX.

Both clients must use the same Firebase backend and share the same data.

The initial development priority is the web application.

The desktop application will be implemented after the web application is stable.

## 2. Technology Stack

### Web

- HTML5
- CSS3
- Vanilla JavaScript with ES modules
- Firebase Authentication
- Cloud Firestore
- Official Firebase JavaScript SDK

Do not introduce frontend frameworks or a backend unless explicitly approved.

### Future Desktop Client

- Java
- JavaFX
- Firebase-compatible authentication and data access

Desktop architecture must be evaluated separately before implementation. Never use Firebase Admin credentials inside a desktop application.

## 3. Domain Model

The application contains three main concepts:

### Group

A logical container for aliases.

### Alias

A named entity belonging to exactly one group.

An alias can be associated with zero, one, or multiple identifiers.

### Identifier

A textual value that can be associated with multiple aliases, including aliases belonging to different groups.

Example:

Group A
- Falcon
  - 101
  - 205
- Night
  - 101

Group B
- Wolf
  - 305

Important:

- An alias belongs to exactly one group.
- An identifier can be shared by multiple aliases.
- Identifiers must be stored as strings, not numbers.
- Preserve leading zeros and non-numeric values.
- Do not automatically add prefixes such as ID-.
- Duplicate alias-identifier relationships must not be allowed.

## 4. Core Functionality

### 4.1 Group Management

Users must be able to:

- Create a group.
- Rename a group.
- Select a group from a dropdown.

The default filter must be All groups.

Group deletion is excluded from the initial version. Do not add delete controls, dialogs, methods, soft deletion, or automatic cleanup.

### 4.2 Alias Management

Users must be able to:

- Create an alias inside a selected group.
- Rename an alias.
- View all identifiers associated with an alias.
- Add identifiers to an alias.

Alias deletion is excluded. Users may remove an alias-identifier relationship by deleting only its relationship document; the global identifier must remain. Do not add alias deletion, soft deletion, or automatic cleanup.

### 4.3 Identifier Management

Users must be able to:

- Associate an existing identifier with an alias.
- Create a new identifier when adding a value.
- Reuse an existing identifier for another alias.

Do not create duplicate identifier records for the same exact value. Users may remove an identifier from an alias by deleting only the relationship document; do not delete the global identifier.

Global identifier deletion and automatic cleanup of unused identifiers are excluded.

### 4.4 Two Display Modes

The main interface must provide two modes.

#### Mode A: Alias → Identifiers

Display aliases and their associated identifiers.

Example:

Falcon
- 101
- 205

Night
- 101

Wolf
- 305

#### Mode B: Identifier → Aliases

Display identifiers and all aliases associated with them.

Example:

101
- Group A / Falcon
- Group A / Night

205
- Group A / Falcon

305
- Group B / Wolf

Both modes must respect the selected group filter.

When All groups is selected, show relationships from every group.

When a specific group is selected, show only aliases belonging to that group.

### 4.5 Search

Implement one search field.

Search must work in both display modes.

Searchable fields:

- Alias name.
- Identifier value.
- Group name.

Requirements:

- Case-insensitive matching.
- Partial matching.
- Dynamic filtering while typing.
- Respect the currently selected group.
- Do not require pressing Enter.

Examples:

- Searching for fal must find Falcon.
- Searching for 101 must find the identifier 101 and its related aliases.
- Searching for Group A must find relevant aliases from that group.

### 4.6 Clipboard

Provide convenient copy actions for:

- Alias names.
- Identifier values.

Use the browser Clipboard API and provide visible feedback when copying succeeds or fails.

### 4.7 User Interface

The interface should be modern, clean, compact, and suitable for frequent professional use.

Main interface elements:

- Application header.
- Current user information.
- Logout button.
- Group selector.
- Group management controls.
- Display mode selector.
- Search field.
- Main results area.
- Actions for creating and editing records.

Provide:

- Loading indicators.
- Empty states.
- Error messages.
- Success feedback.
- No destructive operations are included in the initial version.

The interface must be responsive and usable on standard desktop screens.

Avoid unnecessary animations and visual clutter.

## 5. Authentication

The application is intended exclusively for authorized moderators/analysts.

Implement Firebase Authentication using email and password.

Requirements:

- Login form.
- Logout functionality.
- Authentication state persistence.
- Protected application interface.
- Redirect unauthenticated users to the login screen.
- Do not implement public registration.

User accounts will be created by an administrator.

All authorized users initially have the same permissions and share the same application data.

Do not introduce roles or complex permission management unless requested.

## 6. Firebase Data and Security

Use Cloud Firestore as the shared database.

The data model must support:

- Groups.
- Aliases.
- Identifiers.
- Alias-identifier relationships.

A possible structure:

- groups
- aliases
- identifiers
- aliasIdentifierLinks

The implementation agent may propose a simpler or more suitable Firestore structure, but must document the reasoning before making a significant architectural change.

Security requirements:

- Only authenticated users may access application data.
- Configure Firestore Security Rules.
- Never use public read/write rules.
- Never expose service account credentials.
- Validate data at the application and security-rule levels where appropriate.

Do not claim security is complete until actual Firestore rules have been configured and tested.

## 7. Data Integrity

The application must preserve relationships correctly.

Examples:

- One identifier may belong to several aliases.
- Reusing an identifier must point to the same identifier record.
- Keep the data model suitable for future deletion support; only relationship removal is currently implemented, and it must retain the global identifier.
- Duplicate relationships must be prevented.
- Empty or invalid names must be rejected.
- Identifier values must be preserved exactly as strings.

Consider Firestore transaction or batch operations when multiple documents must be changed together.

## 8. Performance

Expected initial scale:

- Up to approximately 500 aliases.
- Potential maximum around 1,000 aliases.
- Several concurrent users.

A client-side search over loaded records is acceptable at this scale.

Avoid unnecessarily complex search infrastructure.

Document any assumptions and limitations.

## 9. Development Phases

### Phase 1 — Project Foundation

- Inspect project structure.
- Prepare the web application structure.
- Configure Firebase SDK.
- Implement authentication.
- Prepare Firestore data access.
- Implement basic application layout.

### Phase 2 — Core Data Management

- Create and rename groups.
- Create and rename aliases.
- Add identifier records and alias-identifier relationships; reuse existing identifiers.
- No group, alias, or identifier deletion, no soft deletion, and no automatic cleanup. Relationship removal deletes only its link document.
- Data integrity handling.

### Phase 3 — Main Interface

- Alias → Identifiers mode.
- Identifier → Aliases mode.
- Group filtering.
- Search.
- Clipboard actions.

### Phase 4 — Reliability

- Loading and error states.
- Validation.
- Appropriate confirmations for actions that may overwrite or disrupt data; no deletion confirmations.
- Responsive layout.
- Testing.
- Security Rules verification.
- Documentation.

### Phase 5 — Desktop Client

Only after the web application is stable:

- Evaluate JavaFX architecture.
- Implement Firebase authentication.
- Implement shared Firestore data access.
- Reproduce the same functionality.
- Verify synchronization between web and desktop clients.

## 10. Acceptance Criteria

The web application is considered ready when:

1. Authorized users can log in and log out.
2. Unauthorized users cannot access application data.
3. Users can create and rename groups.
4. Users can create and rename aliases.
5. Users can associate identifiers with aliases.
6. Identifiers can be reused across multiple aliases.
7. Both display modes work correctly.
8. Group filtering works in both modes.
9. Search works dynamically in both modes.
10. Clipboard actions work.
11. Data changes are synchronized through Firestore.
12. Data integrity is preserved.
13. Errors and loading states are handled.
14. Firestore Security Rules are configured and tested.
15. README documents setup and execution.

## 11. Implementation Instructions

Start by inspecting the repository and this specification.

Before implementing the application, provide a concise architecture proposal covering:

- Firestore document structure.
- Authentication flow.
- JavaScript module responsibilities.
- Data integrity strategy.
- Security Rules approach.

Wait for approval of the architecture proposal before implementing the main functionality.

After approval, implement the project phase by phase.

Do not skip testing or documentation.

Current restriction: groups, aliases, and identifiers cannot be deleted. Relationship removal is allowed only by deleting the relationship document; do not soft-delete records or automatically clean up unused identifiers.
