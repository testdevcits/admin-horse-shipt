import React, { useEffect, useRef } from "react";
import ClassicEditor from "@ckeditor/ckeditor5-build-classic";

const baseEditorConfig = {
  toolbar: [
    "heading",
    "|",
    "bold",
    "italic",
    "link",
    "bulletedList",
    "numberedList",
    "|",
    "blockQuote",
    "insertTable",
    "undo",
    "redo",
  ],
};

class UploadAdapter {
  constructor(loader, uploadImage) { this.loader = loader; this.uploadImage = uploadImage; }
  async upload() { return { default: await this.uploadImage(await this.loader.file) }; }
  abort() {}
}

const setEditorReadOnly = (editor, readOnly) => {
  if (editor.enableReadOnlyMode && editor.disableReadOnlyMode) {
    if (readOnly) {
      editor.enableReadOnlyMode("legal-content-editor");
    } else if (editor.isReadOnly) {
      editor.disableReadOnlyMode("legal-content-editor");
    }
    return;
  }

  editor.isReadOnly = readOnly;
};

const RichTextEditor = ({ value = "", onChange, disabled = false, uploadImage, onReady }) => {
  const editorElementRef = useRef(null);
  const editorInstanceRef = useRef(null);
  const initialValueRef = useRef(value);
  const initialDisabledRef = useRef(disabled);
  const onChangeRef = useRef(onChange);
  const onReadyRef = useRef(onReady);
  const uploadImageRef = useRef(uploadImage);

  useEffect(() => {
    onChangeRef.current = onChange;
    onReadyRef.current = onReady;
    uploadImageRef.current = uploadImage;
  }, [onChange, onReady, uploadImage]);

  useEffect(() => {
    let mounted = true;

    const config = uploadImageRef.current ? {
      ...baseEditorConfig,
      toolbar: ["heading", "|", "bold", "italic", "link", "uploadImage", "bulletedList", "numberedList", "|", "blockQuote", "insertTable", "undo", "redo"],
    } : baseEditorConfig;
    ClassicEditor.create(editorElementRef.current, config)
      .then((editor) => {
        if (!mounted) {
          editor.destroy();
          return;
        }

        editorInstanceRef.current = editor;
        if (uploadImageRef.current) {
          editor.plugins.get("FileRepository").createUploadAdapter = loader => new UploadAdapter(loader, uploadImageRef.current);
        }
        editor.setData(initialValueRef.current || "");
        setEditorReadOnly(editor, initialDisabledRef.current);
        onReadyRef.current?.(editor);

        editor.model.document.on("change:data", () => {
          onChangeRef.current(editor.getData());
        });
      })
      .catch((error) => {
        console.error("Rich text editor failed to initialize", error);
        editorElementRef.current?.setAttribute("data-editor-error", "true");
      });

    return () => {
      mounted = false;

      if (editorInstanceRef.current) {
        onReadyRef.current?.(null);
        editorInstanceRef.current.destroy();
        editorInstanceRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    const editor = editorInstanceRef.current;

    if (editor && value !== editor.getData()) {
      editor.setData(value || "");
    }
  }, [value]);

  useEffect(() => {
    if (editorInstanceRef.current) {
      setEditorReadOnly(editorInstanceRef.current, disabled);
    }
  }, [disabled]);

  return (
    <div className="legal-rich-editor">
      <div ref={editorElementRef} />
    </div>
  );
};

export default RichTextEditor;
