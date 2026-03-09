import { describe, it, expect } from 'vitest';
import { snakeToCamel, camelToSnake, convertKeysToCamelCase, convertKeysToSnakeCase } from './case.js';

describe('snakeToCamel', () => {
  it('converts basic snake_case', () => {
    expect(snakeToCamel('display_name')).toBe('displayName');
  });

  it('converts multiple underscores', () => {
    expect(snakeToCamel('next_page_token')).toBe('nextPageToken');
  });

  it('handles single word', () => {
    expect(snakeToCamel('name')).toBe('name');
  });

  it('handles numeric segments', () => {
    expect(snakeToCamel('v1_organization')).toBe('v1Organization');
  });
});

describe('camelToSnake', () => {
  it('converts basic camelCase', () => {
    expect(camelToSnake('displayName')).toBe('display_name');
  });

  it('converts multiple capitals', () => {
    expect(camelToSnake('nextPageToken')).toBe('next_page_token');
  });

  it('handles single word', () => {
    expect(camelToSnake('name')).toBe('name');
  });
});

describe('convertKeysToCamelCase', () => {
  it('converts flat object keys', () => {
    expect(convertKeysToCamelCase({ display_name: 'Test', create_time: '2024' })).toEqual({
      displayName: 'Test',
      createTime: '2024',
    });
  });

  it('converts nested objects recursively', () => {
    expect(
      convertKeysToCamelCase({
        outer_key: {
          inner_key: 'value',
          deep_nested: { final_key: true },
        },
      }),
    ).toEqual({
      outerKey: {
        innerKey: 'value',
        deepNested: { finalKey: true },
      },
    });
  });

  it('converts arrays', () => {
    expect(convertKeysToCamelCase([{ item_name: 'a' }, { item_name: 'b' }])).toEqual([
      { itemName: 'a' },
      { itemName: 'b' },
    ]);
  });

  it('passes primitives through', () => {
    expect(convertKeysToCamelCase('hello')).toBe('hello');
    expect(convertKeysToCamelCase(42)).toBe(42);
    expect(convertKeysToCamelCase(null)).toBe(null);
    expect(convertKeysToCamelCase(true)).toBe(true);
  });
});

describe('convertKeysToSnakeCase', () => {
  it('converts flat object keys', () => {
    expect(convertKeysToSnakeCase({ displayName: 'Test', pageSize: 10 })).toEqual({
      display_name: 'Test',
      page_size: 10,
    });
  });

  it('converts nested objects recursively', () => {
    expect(convertKeysToSnakeCase({ connectionId: 'c1', nestedObj: { innerKey: 'v' } })).toEqual({
      connection_id: 'c1',
      nested_obj: { inner_key: 'v' },
    });
  });
});
