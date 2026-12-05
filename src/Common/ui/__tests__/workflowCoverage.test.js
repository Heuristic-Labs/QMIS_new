import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'

const routeFiles = [
    '../../../Routes/DirectorRoutes.jsx',
    '../../../Routes/CoordinatorRoutes.jsx',
    '../../../Routes/TeacherRoutes.jsx',
]

test('student allocation opens placement for principal roles; teacher gets class roster', async () => {
    const [director, coordinator, teacher] = await Promise.all(
        routeFiles.map((file) => readFile(new URL(file, import.meta.url), 'utf8')),
    )

    for (const source of [director, coordinator, teacher]) {
        assert.doesNotMatch(
            source,
            /path=["']\/[^"']+\/student-allocation[^"']*["']\s+element=\{<Navigate\s+to=["'][^"']+\/dashboard/,
        )
    }

    assert.match(director, /student-allocation/)
    assert.match(director, /PlacementRoutes|PendingPlacementList/)
    assert.match(coordinator, /\/coordinator\/student-allocation/)
    assert.match(coordinator, /PendingPlacementList/)
    assert.match(teacher, /TeacherClassRoster/)
    assert.match(teacher, /\/teacher\/student-allocation/)
})
