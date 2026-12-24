import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { Script } from 'node:vm';
import ts from 'typescript';

test('retained preview failure explains the file dependency and preserves retry', async () => {
  const source = await readFile(new URL('../src/migration/ResourcePreview.client.tsx', import.meta.url), 'utf8');
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
  });
  const states = [], dependencies = [], requests = [];
  let cursor, effects;
  const jsx = (type, props) => ({ type, props });
  const hooks = {
    useRef: current => ({ current }),
    useState(initial) {
      const i = cursor++;
      if (!(i in states)) states[i] = initial;
      return [states[i], value => { states[i] = typeof value === 'function' ? value(states[i]) : value; }];
    },
    useEffect(effect, deps) {
      const i = cursor++;
      if (deps.some((value, j) => value !== dependencies[i]?.[j])) effects.push(effect);
      dependencies[i] = deps;
    },
  };
  const exports = {};
  new Script(outputText).runInNewContext({
    exports, AbortController,
    window: { addEventListener() {}, setTimeout() {}, clearTimeout() {} },
    require: name => name === 'react' ? hooks : name === 'react/jsx-runtime' ? { jsx, jsxs: jsx } : { Button: 'button' },
    async fetch(url, options) {
      requests.push([url, options.method]);
      return { ok: requests.length === 2, headers: new Headers({
        'content-type': 'text/html', 'content-security-policy': 'sandbox allow-scripts allow-forms',
      }) };
    },
  });
  const props = { url: '/preview', type: 'html', name: 'Example', onClose() {} };
  function render() {
    cursor = 0;
    effects = [];
    const view = exports.ResourcePreview(props);
    for (const effect of effects) effect();
    return view.props;
  }
  assert.equal(render().role, 'status');
  await new Promise(setImmediate);
  const alert = render();
  assert.equal(alert.role, 'alert');
  const [message, retry] = alert.children;
  assert.doesNotMatch(message.props.children, /You can still read or download the original files/);
  assert.match(message.props.children, /Reading or downloading these retained files also requires the MCP service\./);
  assert.equal(retry.props.children, 'Retry preview');
  retry.props.onClick();
  render();
  assert.equal(render().role, 'status');
  await new Promise(setImmediate);
  const frame = render().children.find(child => child.type === 'iframe');
  assert.equal(frame.props.src, props.url);
  assert.deepEqual(requests, [[props.url, 'HEAD'], [props.url, 'HEAD']]);
});
