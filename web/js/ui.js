const loadingView = document.querySelector("#loading-view");
const loginView = document.querySelector("#login-view");
const appView = document.querySelector("#app-view");
const errorView = document.querySelector("#error-view");
const configurationView = document.querySelector("#configuration-view");
const views = [loadingView, loginView, appView, errorView, configurationView];

function showOnly(viewToShow) {
  for (const view of views) view.hidden = view !== viewToShow;
}

export function showLoading() { showOnly(loadingView); }
export function showLogin() { showOnly(loginView); }

export function showApplication(user) {
  showOnly(appView);
  const email = user.email ?? "Користувач";
  document.querySelector("#sidebar-user-label").textContent = email;
  document.querySelector("#topbar-user-label").textContent = email;
  const initials = email.split("@")[0].split(/[._-]/).filter(Boolean).slice(0, 2).map((part) => part[0]).join("").toUpperCase() || "АМ";
  document.querySelector("#sidebar-avatar").textContent = initials;
}

export function showConfigurationError(message) {
  showOnly(configurationView);
  document.querySelector("#configuration-error").textContent = message;
}

export function showAuthStateError(message) {
  showOnly(errorView);
  document.querySelector("#fatal-error").textContent = message;
}

export function showLoginError(message) {
  const error = document.querySelector("#login-error");
  error.textContent = message;
  error.hidden = false;
}

export function clearLoginError() {
  const error = document.querySelector("#login-error");
  error.textContent = "";
  error.hidden = true;
}

export function showApplicationError(message) {
  const error = document.querySelector("#app-error");
  error.textContent = message;
  error.hidden = false;
}

export function setWorkspaceStatus(message, kind = "") {
  const status = document.querySelector("#workspace-status");
  status.textContent = message;
  status.className = `message workspace-status ${kind}`.trim();
  status.hidden = !message;
}

function emptyRow(message) {
  const row = document.createElement("li");
  row.className = "empty-state";
  row.textContent = message;
  return row;
}

export function renderResults(results, mode, query, selected = null, auditEvents = [], links = [], identifiers = [], emptyMessage = "") {
  const list = document.querySelector("#results-list");
  const title = document.querySelector("#results-title");
  const summary = document.querySelector("#results-summary");
  list.replaceChildren();
  title.textContent = mode === "alias" ? "Псевдоніми" : "ID";

  if (!results.length) {
    summary.textContent = "";
    list.append(emptyRow(emptyMessage || (query.trim() ? "За запитом нічого не знайдено." : "Даних поки немає.")));
    return;
  }

  if (mode === "alias") {
    const aliasCount = results.reduce((count, group) => count + group.aliases.length, 0);
    summary.textContent = `${aliasCount} псевдонімів · ${results.length} підрозділів`;
    const groupsById = new Map(results.map((group) => [group.id, group]));
    const identifiersById = new Map(identifiers.map((identifier) => [identifier.id, identifier]));
    for (const group of results) {
      const groupRow = document.createElement("li");
      groupRow.className = "result-group";
      const heading = document.createElement("div");
      heading.className = "result-group-heading";
      const groupName = document.createElement("strong");
      groupName.textContent = group.name;
      const count = document.createElement("span");
      count.className = "group-alias-count";
      count.textContent = `${group.aliases.length}`;
      const editGroup = document.createElement("button");
      editGroup.type = "button";
      editGroup.className = "icon-button compact-icon-button";
      editGroup.textContent = "✎";
      editGroup.title = `Перейменувати підрозділ ${group.name}`;
      editGroup.setAttribute("aria-label", editGroup.title);
      editGroup.dataset.editGroup = group.id;
      heading.append(groupName, count, editGroup);
      const aliases = document.createElement("ul");
      aliases.className = "result-list";
      for (const alias of group.aliases) {
        const allLinkedIds = links
          .filter((link) => link.aliasId === alias.id)
          .map((link) => identifiersById.get(link.identifierId))
          .filter(Boolean);
        aliases.append(makeAliasRow({ ...alias, identifiers: allLinkedIds }, groupsById.get(alias.groupId)?.name ?? group.name, selected, auditEvents, links));
      }
      groupRow.append(heading, aliases);
      list.append(groupRow);
    }
    return;
  }

  summary.textContent = `${results.length} ID зі зв’язками`;
  for (const identifier of results) list.append(makeIdentifierRow(identifier, selected, auditEvents, links));
}

function makeAliasRow(alias, groupName, selected, auditEvents, links) {
  const row = document.createElement("li");
  row.className = `record-row alias-row${selected?.kind === "alias" && selected.id === alias.id ? " selected" : ""}`;
  const main = document.createElement("button");
  main.type = "button";
  main.className = "record-select alias-select";
  main.dataset.selectKind = "alias";
  main.dataset.selectId = alias.id;
  main.setAttribute("aria-pressed", String(selected?.kind === "alias" && selected.id === alias.id));
  const name = document.createElement("span");
  name.className = "record-name";
  name.textContent = alias.name;
  name.title = alias.name;
  main.append(name);
  main.title = makeRecordTooltip(alias, "alias", auditEvents);

  const ids = document.createElement("div");
  ids.className = "inline-ids";
  if (!alias.identifiers.length) {
    const empty = document.createElement("span");
    empty.className = "muted inline-empty";
    empty.textContent = "ID не пов’язані";
    ids.append(empty);
  } else {
    for (const identifier of alias.identifiers) ids.append(makeIdChip(identifier, auditEvents));
  }

  const info = makeRecordInfo(alias, "alias", auditEvents);
  const visibleIdentifierIds = new Set(alias.identifiers.map((identifier) => identifier.id));
  const menu = makeAliasMenu(alias, links.filter((link) => link.aliasId === alias.id && visibleIdentifierIds.has(link.identifierId)));
  row.append(main, ids, makeCopyButton(alias.name, `Копіювати псевдонім ${alias.name}`), info, menu);
  return row;
}

function makeIdChip(identifier, auditEvents) {
  const chip = document.createElement("span");
  chip.className = "id-chip";
  const text = document.createElement("code");
  text.textContent = identifier.value;
  text.title = makeRecordTooltip(identifier, "identifier", auditEvents);
  const info = makeRecordInfo(identifier, "identifier", auditEvents);
  const copy = makeCopyButton(identifier.value, `Копіювати ID ${identifier.value}`);
  chip.append(text, info, copy);
  return chip;
}

function makeIdentifierRow(identifier, selected, auditEvents, links) {
  const row = document.createElement("li");
  row.className = `record-row identifier-row${selected?.kind === "identifier" && selected.id === identifier.id ? " selected" : ""}`;
  const main = document.createElement("button");
  main.type = "button";
  main.className = "record-select identifier-select";
  main.dataset.selectKind = "identifier";
  main.dataset.selectId = identifier.id;
  main.setAttribute("aria-pressed", String(selected?.kind === "identifier" && selected.id === identifier.id));
  const idValue = document.createElement("span");
  idValue.className = "record-name id-record-name";
  idValue.textContent = identifier.value;
  idValue.title = makeRecordTooltip(identifier, "identifier", auditEvents);
  main.append(idValue);
  main.title = idValue.title;

  const aliases = document.createElement("ul");
  aliases.className = "linked-aliases-list";
  for (const alias of identifier.aliases) {
    const item = document.createElement("li");
    const aliasName = document.createElement("span");
    aliasName.className = "linked-alias-name";
    aliasName.textContent = alias.name;
    aliasName.title = makeRecordTooltip(alias, "alias", auditEvents);
    const groupName = document.createElement("span");
    groupName.className = "linked-alias-group";
    groupName.textContent = alias.groupName;
    item.append(aliasName, groupName, makeRecordInfo(alias, "alias", auditEvents), makeCopyButton(alias.name, `Копіювати псевдонім ${alias.name}`));
    aliases.append(item);
  }
  const info = makeRecordInfo(identifier, "identifier", auditEvents);
  const menu = makeIdentifierMenu(identifier, identifier.aliases, links);
  row.append(main, aliases, makeCopyButton(identifier.value, `Копіювати ID ${identifier.value}`), info, menu);
  return row;
}

function makeAliasMenu(alias, links) {
  const menu = makeMenu("Меню псевдоніма");
  menu.append(menuAction("Перейменувати", { "data-edit-alias": alias.id }));
  menu.append(menuAction("Перемістити до підрозділу", { "data-move-alias": alias.id }));
  menu.append(menuAction("Додати ID", { "data-add-identifier": alias.id }));
  if (links.length) {
    const submenu = document.createElement("details");
    submenu.className = "row-submenu";
    const summary = document.createElement("summary");
    summary.textContent = "Від’єднати ID";
    const list = document.createElement("div");
    list.className = "context-menu nested-context-menu";
    for (const link of links) {
      const value = alias.identifiers.find((item) => item.id === link.identifierId)?.value ?? "ID";
      list.append(menuAction(`Від’єднати ${value}`, { "data-remove-link": link.id }));
    }
    submenu.append(summary, list);
    menu.querySelector(".context-menu").append(submenu);
  }
  return menu;
}

function makeIdentifierMenu(identifier, aliases, links) {
  const menu = makeMenu("Меню ID");
  menu.append(menuAction("Додати псевдонім", { "data-add-alias": identifier.id }));
  if (aliases.length) {
    const submenu = document.createElement("details");
    submenu.className = "row-submenu";
    const summary = document.createElement("summary");
    summary.textContent = "Від’єднати псевдонім";
    const list = document.createElement("div");
    list.className = "context-menu nested-context-menu";
    for (const alias of aliases) {
      const link = links.find((item) => item.aliasId === alias.id && item.identifierId === identifier.id);
      if (link) list.append(menuAction(`Від’єднати ${alias.name}`, { "data-remove-link": link.id }));
    }
    submenu.append(summary, list);
    menu.querySelector(".context-menu").append(submenu);
  }
  return menu;
}

function makeMenu(label) {
  const details = document.createElement("details");
  details.className = "row-menu";
  const summary = document.createElement("summary");
  summary.textContent = "⋯";
  summary.title = label;
  summary.setAttribute("aria-label", label);
  const content = document.createElement("div");
  content.className = "context-menu";
  details.append(summary, content);
  return details;
}

function menuAction(label, dataAttributes) {
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = label;
  if (Object.hasOwn(dataAttributes, "data-remove-link")) button.className = "danger-action";
  for (const [name, value] of Object.entries(dataAttributes)) button.setAttribute(name, value);
  return button;
}

function makeRecordInfo(record, kind, auditEvents) {
  const info = document.createElement("details");
  info.className = "record-info";
  const summary = document.createElement("summary");
  summary.textContent = "i";
  summary.title = "Дати запису";
  summary.setAttribute("aria-label", "Показати дати запису");
  const content = document.createElement("div");
  content.className = "record-info-popover";
  const created = record.createdAt;
  const updated = lastRecordChange(record, kind, auditEvents);
  if (created) content.append(makeDateLine("Створено", created));
  if (updated) content.append(makeDateLine("Остання зміна", updated));
  if (!created && !updated) {
    const unavailable = document.createElement("p");
    unavailable.textContent = "Дати запису невідомі.";
    content.append(unavailable);
  }
  info.append(summary, content);
  return info;
}

function lastRecordChange(record, kind, auditEvents) {
  const matchingEvents = auditEvents.filter((event) => {
    if (event.entityType === kind && event.entityId === record.id) return true;
    if (kind === "alias") return event.relatedEntityIds?.aliasId === record.id;
    if (kind === "identifier") return event.relatedEntityIds?.identifierId === record.id;
    return false;
  });
  const latest = matchingEvents.reduce((max, event) => Math.max(max, timestampMillis(event.occurredAt)), 0);
  return latest ? new Date(latest) : record.updatedAt;
}

function makeRecordTooltip(record, kind, auditEvents) {
  const created = record.createdAt;
  const updated = lastRecordChange(record, kind, auditEvents);
  const createdText = created ? formatRecordDate(created) : "невідомо";
  const updatedText = updated ? formatRecordDate(updated) : "невідомо";
  return `Створено: ${createdText}. Остання зміна: ${updatedText}. Натисніть «i», щоб переглянути дати.`;
}

function formatRecordDate(value) {
  const date = value?.toDate ? value.toDate() : value instanceof Date ? value : null;
  return date ? new Intl.DateTimeFormat("uk-UA", { dateStyle: "medium", timeStyle: "short" }).format(date) : "невідомо";
}

function makeDateLine(label, value) {
  const line = document.createElement("p");
  const name = document.createElement("span");
  name.textContent = `${label}: `;
  const date = document.createElement("time");
  const parsed = value?.toDate ? value.toDate() : value instanceof Date ? value : null;
  date.textContent = parsed
    ? new Intl.DateTimeFormat("uk-UA", { dateStyle: "medium", timeStyle: "short" }).format(parsed)
    : "—";
  line.append(name, date);
  return line;
}

function makeCopyButton(value, label) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "icon-button copy-icon-button";
  button.title = label;
  button.setAttribute("aria-label", label);
  button.dataset.copyValue = value;
  const icon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  icon.setAttribute("viewBox", "0 0 24 24");
  icon.setAttribute("aria-hidden", "true");
  icon.innerHTML = '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/>';
  button.append(icon);
  return button;
}

function timestampMillis(value) {
  if (value?.toMillis) return value.toMillis();
  return value instanceof Date ? value.getTime() : 0;
}

function formatAuditTime(value) {
  const date = value?.toDate ? value.toDate() : value instanceof Date ? value : null;
  return date ? new Intl.DateTimeFormat("uk-UA", { dateStyle: "medium", timeStyle: "short" }).format(date) : "Щойно";
}

function makeHistoryDescription(event) {
  const previous = event.previousValues ?? {};
  const next = event.newValues ?? {};
  const description = document.createElement("div");
  description.className = "history-description";
  let action = "Зафіксовано зміну";
  let values = null;
  if (event.entityType === "group" && event.actionType === "created") {
    action = "Створено підрозділ"; values = [next.name];
  } else if (event.entityType === "group" && event.actionType === "renamed") {
    action = "Підрозділ перейменовано"; values = [previous.name, next.name];
  } else if (event.entityType === "alias" && event.actionType === "created") {
    action = "Створено псевдонім"; values = [next.name];
  } else if (event.entityType === "alias" && event.actionType === "renamed") {
    action = "Псевдонім перейменовано"; values = [previous.name, next.name];
  } else if (event.entityType === "alias" && event.actionType === "moved") {
    action = "Псевдонім переміщено"; values = [`Підрозділ ${previous.groupName}`, `Підрозділ ${next.groupName}`];
  } else if (event.entityType === "identifier" && event.actionType === "created") {
    action = "Створено ID"; values = [next.value];
  } else if (event.entityType === "aliasIdentifierLink" && event.actionType === "added") {
    action = "Додано ID"; values = [next.identifierValue, `до ${next.aliasName}`];
  } else if (event.entityType === "aliasIdentifierLink" && event.actionType === "removed") {
    action = "ID від’єднано"; values = [previous.identifierValue, `від ${previous.aliasName}`];
  }

  const label = document.createElement("strong");
  label.className = "history-action";
  label.textContent = action;
  description.append(label);
  if (values?.[0]) {
    const valueList = document.createElement("span");
    valueList.className = "history-change-values";
    const comparison = (event.entityType === "group" && event.actionType === "renamed")
      || (event.entityType === "alias" && ["renamed", "moved"].includes(event.actionType));
    values.forEach((value, index) => {
      if (index === 1 && comparison) {
        const arrow = document.createElement("span");
        arrow.className = "history-change-arrow";
        arrow.textContent = "→";
        valueList.append(arrow);
      } else if (index > 0) {
        valueList.append(document.createTextNode(" "));
      }
      const valueNode = document.createElement("span");
      valueNode.className = comparison
        ? (index === 0 ? "history-value-old" : "history-value-new")
        : (index === 0 && values.length === 1 ? "history-value-new" : "history-value-context");
      valueNode.textContent = value;
      valueList.append(valueNode);
    });
    description.append(valueList);
  }
  return description;
}

export function renderHistory(events, errorMessage = "") {
  const list = document.querySelector("#history-list");
  list.replaceChildren();
  if (errorMessage) {
    list.append(emptyRow(errorMessage));
    return;
  }
  if (!events.length) {
    list.append(emptyRow("Подій поки немає."));
    return;
  }
  for (const event of events) {
    const item = document.createElement("li");
    item.className = "history-event";
    item.dataset.eventType = event.entityType;
    const marker = document.createElement("span");
    marker.className = "history-event-marker";
    marker.setAttribute("aria-hidden", "true");
    const body = document.createElement("div");
    body.className = "history-event-content";
    const metadata = document.createElement("div");
    metadata.className = "history-event-meta";
    const time = document.createElement("time");
    time.textContent = event.displayTime ?? formatAuditTime(event.occurredAt);
    const user = document.createElement("span");
    user.textContent = event.displayUser ?? event.actorEmail ?? `Користувач ${event.actorUid}`;
    metadata.append(time, user);
    body.append(makeHistoryDescription(event), metadata);
    item.append(marker, body);
    list.append(item);
  }
}
