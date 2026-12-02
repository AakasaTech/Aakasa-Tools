import type { Metadata } from 'next';
import { ToolShell } from '@aakasa/tool-shell';
import { GraphQLFormatter } from './GraphQLFormatter';

const TITLE = 'GraphQL Query Formatter - Free Online Tool | Aakasa Toolbox';
const DESCRIPTION =
  'Format, validate and minify GraphQL queries, mutations, subscriptions and fragments with the official GraphQL.js parser, with line and column errors and a JSON variables panel. Runs entirely in your browser.';
const CANONICAL_URL = 'https://aakasa.dev/tools/graphql-formatter';

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: {
    canonical: CANONICAL_URL,
  },
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    url: CANONICAL_URL,
    siteName: 'Aakasa Toolbox',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: TITLE,
    description: DESCRIPTION,
  },
};

export default function GraphQLFormatterPage() {
  return (
    <ToolShell
      title="GraphQL Query Formatter"
      description="Format, validate, and minify GraphQL queries instantly."
      category="developer"
      tier="free"
      relatedTools={['json-formatter', 'sql-formatter', 'regex-tester']}
      faq={[
        {
          question: 'What does formatting a GraphQL query improve?',
          answer:
            'Formatting gives a query consistent indentation and structure: one field per line, each nested selection indented under its parent, arguments and variables written in a uniform style, and fragments set apart by blank lines. That makes deeply nested selections far easier to read, review in a diff and debug. This tool parses your query with the official GraphQL.js library and prints it back with its canonical formatting (two-space indentation) rather than rearranging text, so the result is the same query, just laid out consistently. Minify does the opposite — it strips whitespace, commas and comments that GraphQL ignores, which is handy when embedding a query as a string constant.',
        },
        {
          question: 'What does this tool validate — and what does it not?',
          answer:
            'It validates syntax only: whether your text is well-formed GraphQL (balanced braces and parentheses, valid selections, arguments, variables, directives and fragments). Errors come straight from the GraphQL.js parser, with line and column. It does not validate your query against a schema — it has no knowledge of any particular API, so it cannot tell whether a field, argument, type or fragment target actually exists, whether a variable is used correctly, or whether the query would run. A schema validator is a different tool; a query that passes here can still be rejected by a real server. One more thing to know: comments (lines starting with #) are not part of the parsed query, so formatting and minifying remove them, and the tool tells you when that happens.',
        },
        {
          question: 'What is the Variables panel for?',
          answer:
            'Real GraphQL requests usually send a query alongside a JSON "variables" object. The optional Variables panel validates and formats (or minifies) that JSON with the same logic as the JSON Formatter, pointing to the line and column of any JSON error. Nothing is executed or sent, and the tool does not cross-check the variables against the query.',
        },
        {
          question: 'Is my query or variables data sent anywhere?',
          answer:
            'No. Parsing, formatting, minifying and the variables check all run in your browser. Nothing you paste is uploaded, logged or stored, which matters because queries and variables can contain IDs, tokens or other sensitive values. Reloading or closing the page clears everything.',
        },
      ]}
    >
      <GraphQLFormatter />
    </ToolShell>
  );
}
