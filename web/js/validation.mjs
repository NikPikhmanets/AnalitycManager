export function normalizeName(value) {
  return value.trim().toLowerCase();
}

export function validateName(value, entityLabel) {
  if (typeof value !== "string" || normalizeName(value) === "") {
    const error = new Error(`Введіть назву: ${entityLabel.toLowerCase()}.`);
    error.code = "data/empty-name";
    throw error;
  }

  return value.trim();
}

function duplicateError(entityLabel, codeLabel) {
  const labels = { group: "Підрозділ", alias: "Псевдонім" };
  const error = new Error(`${labels[entityLabel] ?? entityLabel} із такою назвою вже існує.`);
  error.code = `data/duplicate-${codeLabel}`;
  return error;
}

export function assertUniqueGroupName(name, groups, excludedGroupId = null) {
  const normalizedName = normalizeName(name);
  const duplicate = groups.some((group) =>
    group.id !== excludedGroupId &&
    typeof group.name === "string" &&
    normalizeName(group.name) === normalizedName
  );

  if (duplicate) throw duplicateError("group", "group-name");
}

export function assertUniqueAliasName(name, aliases, groupId, excludedAliasId = null) {
  const normalizedName = normalizeName(name);
  const duplicate = aliases.some((alias) =>
    alias.id !== excludedAliasId &&
    alias.groupId === groupId &&
    typeof alias.name === "string" &&
    normalizeName(alias.name) === normalizedName
  );

  if (duplicate) throw duplicateError("alias", "alias-name");
}
