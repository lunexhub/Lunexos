import { useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Upload, CheckCircle2, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

interface DocumentUploaderProps {
  documentName: string;
  onUpload: (file: File) => Promise<void>;
  disabled?: boolean;
}

export function DocumentUploader({ documentName, onUpload, disabled }: DocumentUploaderProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploaded, setUploaded] = useState(false);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      setUploaded(false);
    }
    e.target.value = "";
  };

  const handleUpload = async () => {
    if (!selectedFile) return;
    setUploading(true);
    try {
      await onUpload(selectedFile);
      setUploaded(true);
      setSelectedFile(null);
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-2">
      <input
        ref={inputRef}
        type="file"
        accept="image/*,.pdf"
        className="hidden"
        onChange={handleFileChange}
        disabled={disabled}
      />

      {uploaded ? (
        <div className="flex items-center gap-2 text-success text-sm">
          <CheckCircle2 className="h-4 w-4" />
          <span>Uploaded! Pending verification.</span>
        </div>
      ) : (
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            className="gap-2 border-border"
            onClick={() => inputRef.current?.click()}
            disabled={disabled || uploading}
          >
            Choose File
          </Button>
          <span className="text-xs text-muted-foreground truncate max-w-[200px]">
            {selectedFile ? selectedFile.name : "no file chosen"}
          </span>
          {selectedFile && (
            <Button
              size="sm"
              className={cn("gap-2 gradient-gold text-primary-foreground shadow-gold")}
              onClick={handleUpload}
              disabled={uploading}
            >
              {uploading ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Uploading…
                </>
              ) : (
                <>
                  <Upload className="h-3.5 w-3.5" />
                  Upload {documentName}
                </>
              )}
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
