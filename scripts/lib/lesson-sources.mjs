// The site lesson sources are the only source of the lessons (Change 197). The release
// registry and the content validator read the structure they need straight from them
// via the TypeScript AST (Change 245) instead of fragile regexes.
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";

const require = createRequire(
  new URL("../../apps/web/package.json", import.meta.url),
);
const ts = require("typescript");

const CONTENT = new URL("../../apps/web/src/entities/", import.meta.url);
const parsedCache = new Map();

/** The module text of a topic (`lesson`) or course (`course`) lesson. */
export function lessonSource(kind, id) {
  return readFileSync(
    new URL(`${kind}/content/${id}.lesson.tsx`, CONTENT),
    "utf8",
  );
}

function propertyNameText(name) {
  if (
    ts.isIdentifier(name) ||
    ts.isStringLiteral(name) ||
    ts.isNumericLiteral(name)
  ) {
    return name.text;
  }
  return undefined;
}

function getProp(obj, key) {
  if (!obj || !ts.isObjectLiteralExpression(obj)) return undefined;
  for (const prop of obj.properties) {
    if (ts.isPropertyAssignment(prop) && propertyNameText(prop.name) === key) {
      return prop.initializer;
    }
  }
  return undefined;
}

function stringValue(node) {
  if (!node) return undefined;
  if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) {
    return node.text;
  }
  return undefined;
}

function numberValue(node) {
  if (!node) return undefined;
  if (ts.isNumericLiteral(node)) return Number(node.text);
  return undefined;
}

function stringArray(node, context) {
  if (!node || !ts.isArrayLiteralExpression(node)) {
    throw new Error(`Unsupported string array shape: ${context}`);
  }
  return node.elements.map((element) => {
    const value = stringValue(element);
    if (value === undefined) {
      throw new Error(`Unsupported string array element: ${context}`);
    }
    return value;
  });
}

function parseLessonModule(kind, id) {
  const key = `${kind}:${id}`;
  const cached = parsedCache.get(key);
  if (cached) return cached;
  const source = lessonSource(kind, id);
  const fileName = `${id}.lesson.tsx`;
  const sourceFile = ts.createSourceFile(
    fileName,
    source,
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TSX,
  );
  const expectedCallee =
    kind === "lesson" ? "defineLesson" : "defineCourseLesson";
  let exportName;
  let definition;
  for (const statement of sourceFile.statements) {
    if (!ts.isVariableStatement(statement)) continue;
    const isExported = statement.modifiers?.some(
      (modifier) => modifier.kind === ts.SyntaxKind.ExportKeyword,
    );
    if (!isExported) continue;
    for (const decl of statement.declarationList.declarations) {
      if (!ts.isIdentifier(decl.name) || !decl.initializer) continue;
      if (
        ts.isCallExpression(decl.initializer) &&
        ts.isIdentifier(decl.initializer.expression) &&
        decl.initializer.expression.text === expectedCallee &&
        decl.initializer.arguments.length >= 1 &&
        ts.isObjectLiteralExpression(decl.initializer.arguments[0])
      ) {
        exportName = decl.name.text;
        definition = decl.initializer.arguments[0];
        break;
      }
    }
    if (definition) break;
  }
  if (!exportName || !definition) {
    throw new Error(`Unsupported lesson export: ${kind} ${id}`);
  }
  const entry = { exportName, definition };
  parsedCache.set(key, entry);
  return entry;
}

function collectSectionPairs(arrayNode, context) {
  if (!arrayNode) return [];
  if (!ts.isArrayLiteralExpression(arrayNode)) {
    throw new Error(`Unsupported concept array shape: ${context}`);
  }
  const items = [];
  for (const element of arrayNode.elements) {
    if (!ts.isObjectLiteralExpression(element)) {
      throw new Error(`Unsupported concept element shape: ${context}`);
    }
    const sectionId = stringValue(getProp(element, "id"));
    const navLabel = stringValue(getProp(element, "navLabel"));
    if (
      !sectionId ||
      !/^[a-z0-9-]+$/.test(sectionId) ||
      navLabel === undefined
    ) {
      throw new Error(`Unsupported concept shape: ${context}`);
    }
    items.push({ id: sectionId, navLabel });
  }
  return items;
}

/** The exported name of the lesson module's definition (`export const x = define…(`). */
export function lessonExport(kind, id) {
  return parseLessonModule(kind, id).exportName;
}

/** Theory section anchors and their navigation labels, excluding final-page sections. */
export function lessonSections(kind, id) {
  const { definition } = parseLessonModule(kind, id);
  const items = [];
  if (kind === "lesson") {
    const theoryNode = getProp(definition, "theory");
    if (theoryNode) items.push(...collectSectionPairs(theoryNode, id));
    const subtopicsNode = getProp(definition, "subtopics");
    if (subtopicsNode && ts.isArrayLiteralExpression(subtopicsNode)) {
      for (const element of subtopicsNode.elements) {
        if (!ts.isObjectLiteralExpression(element)) continue;
        const paidNode = getProp(element, "paid");
        const outlineNode = getProp(paidNode, "outline");
        if (outlineNode) items.push(...collectSectionPairs(outlineNode, id));
      }
    }
  } else {
    const paidNode = getProp(definition, "paid");
    const outlineNode = getProp(paidNode, "outline");
    if (outlineNode) {
      items.push(...collectSectionPairs(outlineNode, id));
    } else {
      const theoryNode = getProp(definition, "theory");
      if (theoryNode) items.push(...collectSectionPairs(theoryNode, id));
    }
  }
  if (!items.length) {
    throw new Error(`Unsupported concept shape: ${id}`);
  }
  return items;
}

/** Plain top-level fields of a course lesson the overview and trees need. */
export function courseLessonFields(id) {
  const { definition } = parseLessonModule("course", id);
  const paidNode = getProp(definition, "paid");
  return {
    level: stringValue(getProp(definition, "level")),
    masteryThreshold: numberValue(getProp(definition, "masteryThreshold")),
    selfCheck: numberValue(getProp(paidNode, "selfCheck")),
  };
}

/**
 * Subtopics of a topic lesson in order (slug, access, level, section ids) and the
 * access of its «Практика и итог», parsed from the TypeScript AST.
 */
export function topicStructure(id) {
  const { definition } = parseLessonModule("lesson", id);
  const listNode = getProp(definition, "subtopics");
  if (!listNode || !ts.isArrayLiteralExpression(listNode)) {
    throw new Error(`Unsupported subtopic shape: ${id}`);
  }
  const subtopics = listNode.elements.map((element) => {
    if (!ts.isObjectLiteralExpression(element)) {
      throw new Error(`Unsupported subtopic shape: ${id}`);
    }
    const slug = stringValue(getProp(element, "slug"));
    const title = stringValue(getProp(element, "title"));
    const conceptIdsNode = getProp(element, "conceptIds");
    if (!slug || !title || !conceptIdsNode) {
      throw new Error(`Unsupported subtopic shape: ${id}`);
    }
    return {
      slug,
      title,
      lead: stringValue(getProp(element, "lead")),
      access: stringValue(getProp(element, "access")) ?? "free",
      level: stringValue(getProp(element, "level")) ?? "core",
      sections: stringArray(conceptIdsNode, `${id}:${slug}`),
    };
  });
  return {
    subtopics,
    finalAccess: getProp(definition, "paidPractice") ? "paid" : "free",
  };
}

/** The access tier of a course lesson; a lesson without one is free. */
export function courseLessonAccess(id) {
  const { definition } = parseLessonModule("course", id);
  return stringValue(getProp(definition, "accessTier")) ?? "free";
}
