import test from 'node:test'
import assert from 'node:assert/strict'
import { schoolClassOptionLabel, sortSchoolClasses } from '../schoolClassOrder.js'

test('pre-primary classes come before Grade 1, in school order', () => {
    assert.deepEqual(
        sortSchoolClasses(['Grade 10', 'Grade 1', 'KG 2', 'Playhome', 'Grade 2', 'PKG', 'KG 1', 'Class 10']),
        ['Playhome', 'PKG', 'KG 1', 'KG 2', 'Grade 1', 'Grade 2', 'Class 10', 'Grade 10'],
    )
})

test('KG 1 is not treated as Grade 1', () => {
    assert.deepEqual(sortSchoolClasses(['Grade 1', 'KG 1']), ['KG 1', 'Grade 1'])
})

test('dropdown labels name Pre, LKG and UKG without changing the stored class', () => {
    assert.equal(schoolClassOptionLabel('Playhome'), 'Playhome (Pre)')
    assert.equal(schoolClassOptionLabel('PKG'), 'PKG (Pre-KG)')
    assert.equal(schoolClassOptionLabel('KG 1'), 'KG 1 (LKG)')
    assert.equal(schoolClassOptionLabel('KG 2'), 'KG 2 (UKG)')
    assert.equal(schoolClassOptionLabel('LKG'), 'LKG')
    assert.equal(schoolClassOptionLabel('Grade 1'), 'Grade 1')
})
