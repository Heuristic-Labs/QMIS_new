export const PARENTS_LIST = []

export const getParentById = (id) =>
    PARENTS_LIST.find((parent) => parent.id === id) ?? null
