function matches(value, query) {
  return String(value ?? "").toLocaleLowerCase().includes(query);
}

function getAliasesForGroup(aliases, groupsById, selectedGroupId) {
  return aliases.filter((alias) =>
    (!selectedGroupId || alias.groupId === selectedGroupId) && groupsById.has(alias.groupId)
  );
}

export function buildAliasViewResults({ groups, aliases, identifiers, links, groupId = "", query = "" }) {
  const normalizedQuery = query.trim().toLocaleLowerCase();
  const groupsById = new Map(groups.map((group) => [group.id, group]));
  const identifiersById = new Map(identifiers.map((identifier) => [identifier.id, identifier]));
  const linksByAliasId = new Map();

  for (const link of links) {
    if (!linksByAliasId.has(link.aliasId)) linksByAliasId.set(link.aliasId, []);
    const identifier = identifiersById.get(link.identifierId);
    if (identifier) linksByAliasId.get(link.aliasId).push(identifier);
  }

  const visibleAliases = getAliasesForGroup(aliases, groupsById, groupId).flatMap((alias) => {
    const group = groupsById.get(alias.groupId);
    const linkedIdentifiers = linksByAliasId.get(alias.id) ?? [];
    if (!normalizedQuery) return [{ ...alias, groupName: group.name, identifiers: linkedIdentifiers }];

    const aliasMatches = matches(alias.name, normalizedQuery) || matches(group.name, normalizedQuery);
    const matchingIdentifiers = linkedIdentifiers.filter((identifier) => matches(identifier.value, normalizedQuery));
    if (!aliasMatches && matchingIdentifiers.length === 0) return [];
    return [{
      ...alias,
      groupName: group.name,
      identifiers: aliasMatches ? linkedIdentifiers : matchingIdentifiers
    }];
  });

  const resultsByGroup = new Map();
  for (const alias of visibleAliases) {
    if (!resultsByGroup.has(alias.groupId)) {
      resultsByGroup.set(alias.groupId, { id: alias.groupId, name: alias.groupName, aliases: [] });
    }
    resultsByGroup.get(alias.groupId).aliases.push(alias);
  }

  return [...resultsByGroup.values()]
    .map((group) => ({
      ...group,
      aliases: group.aliases.sort((left, right) => left.name.localeCompare(right.name))
    }))
    .sort((left, right) => left.name.localeCompare(right.name));
}

export function buildIdentifierViewResults({ groups, aliases, identifiers, links, groupId = "", query = "" }) {
  const normalizedQuery = query.trim().toLocaleLowerCase();
  const groupsById = new Map(groups.map((group) => [group.id, group]));
  const aliasesById = new Map(aliases.map((alias) => [alias.id, alias]));
  const aliasesByIdentifierId = new Map();

  for (const link of links) {
    const alias = aliasesById.get(link.aliasId);
    const group = alias && groupsById.get(alias.groupId);
    if (!alias || !group || (groupId && alias.groupId !== groupId)) continue;
    if (!aliasesByIdentifierId.has(link.identifierId)) aliasesByIdentifierId.set(link.identifierId, []);
    aliasesByIdentifierId.get(link.identifierId).push({ ...alias, groupName: group.name });
  }

  return identifiers.flatMap((identifier) => {
    const linkedAliases = aliasesByIdentifierId.get(identifier.id) ?? [];
    if (linkedAliases.length === 0) return [];
    if (!normalizedQuery) {
      return [{ ...identifier, aliases: linkedAliases.sort(compareAlias) }];
    }

    const identifierMatches = matches(identifier.value, normalizedQuery);
    const matchingAliases = linkedAliases.filter((alias) =>
      matches(alias.name, normalizedQuery) || matches(alias.groupName, normalizedQuery)
    );
    if (!identifierMatches && matchingAliases.length === 0) return [];
    return [{
      ...identifier,
      aliases: (identifierMatches ? linkedAliases : matchingAliases).sort(compareAlias)
    }];
  }).sort((left, right) => left.value.localeCompare(right.value));
}

function compareAlias(left, right) {
  return left.groupName.localeCompare(right.groupName) || left.name.localeCompare(right.name);
}
