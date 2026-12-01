import { useEffect, useState } from 'react'

/** Read a campus collection, then replace the rows once the server copy has loaded. */
export function useHydratedRows(read, hydrate) {
    const [rows, setRows] = useState(() => read())

    useEffect(() => {
        let cancelled = false
        Promise.resolve(hydrate())
            .catch(() => false)
            .finally(() => {
                if (!cancelled) setRows(read())
            })
        return () => {
            cancelled = true
        }
    }, [hydrate, read])

    return rows
}
