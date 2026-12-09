// Read the registered Nest controllers without booting the application or opening a DB connection.
import {readFileSync, readdirSync} from 'node:fs';
import ts from 'typescript';

const directory = new URL('../apps/api/src/', import.meta.url);
const methods = new Set(['Get', 'Post', 'Patch', 'Put', 'Delete', 'Head', 'Options', 'All']);

function decorators(node) {
  return (ts.getDecorators(node) ?? []).map(d => d.expression).filter(ts.isCallExpression);
}

function literalPath(call) {
  if (!call.arguments.length) return '';
  if (!ts.isStringLiteral(call.arguments[0])) throw Error('Expected a literal controller or handler path');
  return call.arguments[0].text;
}

export function registeredOperations() {
  const sources = readdirSync(directory).filter(f => f.endsWith('.ts')).map(file =>
    ts.createSourceFile(file, readFileSync(new URL(file, directory), 'utf8'), ts.ScriptTarget.Latest, true));
  const classes = sources.flatMap(source => source.statements.filter(ts.isClassDeclaration));
  const app = classes.find(c => c.name?.text === 'AppModule');
  const metadata = decorators(app).find(d => d.expression.getText() === 'Module').arguments[0];
  const registry = metadata.properties.find(p => p.name.getText() === 'controllers').initializer;
  const controllers = new Map(classes.filter(c => c.name).map(c => [c.name.text, c]));
  const operations = [];
  for (const entry of registry.elements) {
    const controller = controllers.get(entry.getText());
    const prefix = literalPath(decorators(controller).find(d => d.expression.getText() === 'Controller'));
    for (const member of controller.members) {
      for (const decorator of decorators(member)) {
        const verb = decorator.expression.getText();
        if (!methods.has(verb)) continue;
        const path = ['/api/v1', prefix, literalPath(decorator)].filter(Boolean).join('/');
        operations.push({method: verb.toUpperCase(), path});
      }
    }
  }
  return operations;
}
