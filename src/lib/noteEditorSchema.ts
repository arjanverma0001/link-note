import {
  BlockNoteSchema,
  createStyleSpec,
  defaultBlockSpecs,
  defaultInlineContentSpecs,
  defaultStyleSpecs,
} from "@blocknote/core"
import { codeBlockOptions } from "@blocknote/code-block"
import { createCodeBlockSpec } from "@blocknote/core"

export const FontFamilyStyle = createStyleSpec(
  {
    type: "fontFamily",
    propSchema: "string",
  },
  {
    render: (value) => {
      const span = document.createElement("span")
      span.style.fontFamily = value
      return { dom: span, contentDOM: span }
    },
  }
)

export const FontSizeStyle = createStyleSpec(
  {
    type: "fontSize",
    propSchema: "string",
  },
  {
    render: (value) => {
      const span = document.createElement("span")
      span.style.fontSize = value
      return { dom: span, contentDOM: span }
    },
  }
)

export const noteSchema = BlockNoteSchema.create({
  blockSpecs: {
    ...defaultBlockSpecs,
    codeBlock: createCodeBlockSpec(codeBlockOptions),
  },
  inlineContentSpecs: {
    ...defaultInlineContentSpecs,
  },
  styleSpecs: {
    ...defaultStyleSpecs,
    fontFamily: FontFamilyStyle,
    fontSize: FontSizeStyle,
  },
})

export type NoteSchema = typeof noteSchema