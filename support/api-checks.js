import { isDeepStrictEqual } from 'node:util';

export function responseField(response, field) {
  if (field === 'status' || field === 'mediaType') {
    return response[field];
  }
  if (field === 'body') return response.body;
  if (!field?.startsWith('/')) {
    throw new Error('Use status, mediaType, body or a JSON Pointer starting with / in the response table.');
  }
  return field.slice(1).split('/').reduce((value, segment) => {
    const key = segment.replaceAll('~1', '/').replaceAll('~0', '~');
    return value && typeof value === 'object' && Object.hasOwn(value, key) ? value[key] : undefined;
  }, response.body);
}

function evaluate(value, check, expected) {
  switch (check) {
    case 'equals':
      return isDeepStrictEqual(value, expected);
    case 'uuid':
      return typeof value === 'string' && /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(value);
    case 'non-empty':
      return typeof value === 'string' && /\S/.test(value);
    case 'length':
    case 'max-length':
      if (!Number.isSafeInteger(expected) || expected < 0) {
        throw new Error(`${check} requires a nonnegative integer.`);
      }
      return Array.isArray(value) && (check === 'length' ? value.length === expected : value.length <= expected);
    case 'sequence': {
      // A fixture specifies the exact order, including ties, without assuming a database collation.
      const { fields, rows } = expected ?? {};
      if (!Array.isArray(fields) || !fields.length || !fields.every(f => typeof f === 'string' && f.startsWith('/')) ||
          !Array.isArray(rows) || !rows.every(row => Array.isArray(row) && row.length === fields.length)) {
        throw new Error('sequence requires item JSON pointers in fields and matching tuples in rows.');
      }
      if (!Array.isArray(value)) return false;
      const actual = value.map(body => fields.map(field => responseField({ body }, field)));
      return isDeepStrictEqual(actual, rows);
    }
    default:
      throw new Error(`Unsupported response check: ${check}`);
  }
}

export function compareResponse(response, rows, resolve = value => value) {
  if (!rows.length) throw new Error('Provide at least one response check.');
  return rows.map(({ Field: field, Check: check, Expected: cell }) => {
    const predicate = check === 'uuid' || check === 'non-empty';
    if (predicate && cell !== '') throw new Error(`Leave Expected empty for ${check}.`);
    const expected = predicate ? check : JSON.parse(resolve(cell));
    const actual = responseField(response, field);
    return { field, check, expected, actual, passed: evaluate(actual, check, expected) };
  });
}

export function comparisonTable(checks) {
  const rows = checks.map(({ field, check, expected, actual, passed }) => [
    field, check, JSON.stringify(expected),
    actual === undefined ? '[missing]' : JSON.stringify(actual),
    passed ? 'passed' : 'failed',
  ].join('\t'));
  return ['Field\tCheck\tExpected\tActual\tResult', ...rows].join('\n');
}
