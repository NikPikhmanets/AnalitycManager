
# Code Review Checklist — AnalitycManager

Review every substantial implementation and every completed development phase.

## 1. Architecture

- [ ] Responsibilities are separated logically.
- [ ] No unnecessary abstractions.
- [ ] No unnecessary dependencies.
- [ ] Firebase access is separated from UI rendering.
- [ ] Authentication logic is separated from application logic.
- [ ] Code is readable and maintainable.

## 2. Functionality

- [ ] All requested features are implemented.
- [ ] Both display modes work.
- [ ] Group filtering works correctly.
- [ ] Search works in both modes.
- [ ] Clipboard operations provide feedback.
- [ ] Create and rename operations work correctly; relationship removal deletes only its link document.

## 3. Data Integrity

- [ ] Aliases belong to exactly one group.
- [ ] Identifiers are stored as strings.
- [ ] Identifiers can be shared across aliases.
- [ ] Duplicate relationships are prevented.
- [ ] Shared identifiers are reused across aliases.
- [ ] No group, alias, or identifier deletion or soft deletion; link removal never deletes a shared identifier or cleans up unused identifiers.
- [ ] Concurrent modifications are considered.

## 4. Security

- [ ] Authentication is required.
- [ ] No public registration exists.
- [ ] Firestore Security Rules are restrictive.
- [ ] No Admin SDK credentials are exposed.
- [ ] No passwords are stored in Firestore.
- [ ] Sensitive configuration is not committed.

## 5. JavaScript Quality

- [ ] No unnecessary global variables.
- [ ] ES modules are used correctly.
- [ ] Async operations handle errors.
- [ ] User input is validated.
- [ ] Dynamic content is rendered safely.
- [ ] Event listeners are managed correctly.
- [ ] No obvious memory leaks.

## 6. UI and UX

- [ ] Loading states are present.
- [ ] Empty states are meaningful.
- [ ] Error messages are understandable.
- [ ] No group, alias, or global identifier deletion controls or dialogs are present; relationship removal is scoped to unlinking only.
- [ ] Interface is responsive.
- [ ] Controls have clear labels.
- [ ] No unnecessary visual clutter.

## 7. Testing

- [ ] Relevant functionality has been tested.
- [ ] Edge cases have been considered.
- [ ] Existing functionality still works.
- [ ] No known regression has been introduced.
- [ ] Manual testing requirements are documented.

## 8. Review Report

For each review, provide:

1. Critical issues.
2. Major issues.
3. Minor issues.
4. Security concerns.
5. Missing tests.
6. Recommended improvements.

Do not mark an item as verified unless it has actually been checked.

Do not hide known issues or claim that untested functionality works.
