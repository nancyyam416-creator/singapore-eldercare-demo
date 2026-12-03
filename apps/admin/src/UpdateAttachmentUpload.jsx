import { useRef, useState } from "react";
import { PackageOpen, Upload } from "lucide-react";
import "./app-update-package-picker.css";

export default function UpdateAttachmentUpload({ file, onChange, disabled, error }) {
  const input = useRef(null);
  const [dragging, setDragging] = useState(false);
  const [selectionError, setSelectionError] = useState("");
  const choose = (files) => {
    if (disabled || !files?.length) return;
    const next = files[0];
    if (files.length !== 1) {
      setSelectionError("每次只能选择一个更新附件。");
      return;
    }
    setSelectionError("");
    onChange(next);
  };
  const open = () => input.current?.click();
  return <div className="app-package-field">
    <div className={`ota-file-picker app-package-card${dragging ? " is-dragging" : ""}`}
      onClick={(event) => { if (!disabled && !event.target.closest("button, input")) open(); }}
      onDragOver={(event) => { event.preventDefault(); event.dataTransfer.dropEffect = disabled ? "none" : "copy"; if (!disabled) setDragging(true); }}
      onDragLeave={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setDragging(false); }}
      onDrop={(event) => { event.preventDefault(); setDragging(false); choose(event.dataTransfer.files); }}>
      <input ref={input} type="file" accept=".zip" hidden disabled={disabled} aria-label="选择更新附件"
        onChange={(event) => { choose(event.target.files); event.target.value = ""; }}/>
      <div><PackageOpen size={20} aria-hidden="true"/><span role="status">
        <b title={file?.name}>{file?.name || "尚未选择更新附件"}</b>
        <small>{file ? `${file.size < 1024 ? `${file.size} B` : file.size < 1024 ** 2 ? `${(file.size / 1024).toFixed(1)} KB` : `${(file.size / 1024 ** 2).toFixed(1)} MB`} · 已选择` : "仅限 ZIP，最大 20 MB，支持拖放"}</small>
      </span></div>
      <div className="app-package-actions">
        <button type="button" className="secondary-button" disabled={disabled} onClick={open}><Upload size={15} aria-hidden="true"/>{file ? "更换" : "选择文件"}</button>
        {file && <button type="button" className="table-action danger-text" disabled={disabled} onClick={() => { setSelectionError(""); onChange(null); }}>删除</button>}
      </div>
    </div>
    {(selectionError || error) && <small className="field-error" role="alert">{selectionError || error}</small>}
  </div>;
}
