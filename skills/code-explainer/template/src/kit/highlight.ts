import {LezerHighlighter} from '@canvas-commons/2d';
import {HighlightStyle} from '@codemirror/language';
import {tags as t} from '@lezer/highlight';
import {parser as javaParser} from '@lezer/java';
import {parser as jsParser} from '@lezer/javascript';
import {colors} from './theme';

/** Syntax colours kept deliberately calm so the kit's orange/green/red stay meaningful. */
const style = HighlightStyle.define([
  {tag: [t.keyword, t.modifier, t.controlKeyword, t.definitionKeyword], color: '#c792ea'},
  {tag: [t.string, t.special(t.string)], color: '#c3e88d'},
  {tag: [t.number, t.bool, t.null], color: '#f78c6c'},
  {tag: [t.comment, t.lineComment, t.blockComment], color: '#6b7385', fontStyle: 'italic'},
  {tag: [t.typeName, t.className, t.namespace], color: '#ffcb6b'},
  {tag: [t.function(t.variableName), t.function(t.propertyName)], color: '#82aaff'},
  {tag: [t.definition(t.variableName), t.definition(t.propertyName)], color: colors.text},
  {tag: [t.propertyName], color: '#89ddff'},
  {tag: [t.annotation, t.meta], color: '#89ddff'},
  {tag: [t.tagName, t.angleBracket], color: '#f07178'},
  {tag: [t.attributeName], color: '#ffcb6b'},
  {tag: [t.operator, t.punctuation, t.bracket], color: '#a6accd'},
]);

export const highlighters = {
  java: new LezerHighlighter(javaParser, style),
  ts: new LezerHighlighter(jsParser.configure({dialect: 'ts'}), style),
  tsx: new LezerHighlighter(jsParser.configure({dialect: 'ts jsx'}), style),
  js: new LezerHighlighter(jsParser, style),
};

export type Language = keyof typeof highlighters;
