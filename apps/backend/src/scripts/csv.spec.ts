import { parseCsv, toCsv } from './csv';

describe('csv', () => {
  it('quotes fields with commas, quotes or newlines', () => {
    expect(toCsv([['id', 'name'], ['1', 'Curl, Hammer'], ['2', 'Say "hi"'], ['3', 'a\nb']])).toBe(
      'id,name\n1,"Curl, Hammer"\n2,"Say ""hi"""\n3,"a\nb"\n',
    );
  });

  it('parses what it writes', () => {
    const rows = [['id', 'name', 'url'], ['1', 'Curl, Hammer', ''], ['2', 'Say "hi"', 'https://x/y.png']];
    expect(parseCsv(toCsv(rows))).toEqual(rows);
  });

  it('handles CRLF line endings and a missing trailing newline (spreadsheet exports)', () => {
    expect(parseCsv('a,b\r\n1,2\r\n3,"x\r\ny"')).toEqual([['a', 'b'], ['1', '2'], ['3', 'x\r\ny']]);
  });

  it('ignores blank lines', () => {
    expect(parseCsv('a,b\n\n1,2\n\n')).toEqual([['a', 'b'], ['1', '2']]);
  });

  it('strips a UTF-8 byte-order mark', () => {
    expect(parseCsv('\uFEFFa,b\n1,2')).toEqual([['a', 'b'], ['1', '2']]);
  });
});
