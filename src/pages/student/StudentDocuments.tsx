/**
 * Student portal documents page — view and upload documents.
 * Route: /student/documents
 */

import { useStudentAuth } from "@/context/StudentAuthContext";
import { updateCandidate } from "@/services/data";
import { Card, CardContent } from "@/components/ui/card";
import { StatusBadge, docStatusToVariant } from "@/components/student/StatusBadge";
import { DocumentUploader } from "@/components/student/DocumentUploader";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  FileText,
  Upload,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "@/components/ui/use-toast";

export default function StudentDocuments() {
  const { candidate, refreshCandidate } = useStudentAuth();

  if (!candidate) {
    return (
      <div className="text-center py-12 text-muted-foreground">
        <p>Unable to load your profile. Please log in again.</p>
      </div>
    );
  }

  const c = candidate;
  const docs = c.documents ?? [];

  const notUploaded = docs.filter((d) => d.status === "Not Uploaded");
  const expired = docs.filter((d) => d.status === "Expired");
  const uploaded = docs.filter((d) => d.status === "Uploaded");
  const verified = docs.filter((d) => d.status === "Verified");

  const urgentDocs = [...notUploaded, ...expired];

  const handleUpload = async (docIndex: number, _file: File) => {
    // Mock upload: just update the document status to "Uploaded"
    const updatedDocs = [...docs];
    const today = new Date().toISOString().slice(0, 10);
    updatedDocs[docIndex] = {
      ...updatedDocs[docIndex],
      status: "Uploaded",
      uploadDate: today,
    };

    await updateCandidate(c.id, { documents: updatedDocs });
    await refreshCandidate();

    toast({
      title: "Document uploaded",
      description: `${docs[docIndex].name} has been uploaded. Pending admin verification.`,
    });
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <FileText className="h-6 w-6 text-gold" />
          Documents
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          {verified.length + uploaded.length} of {docs.length} documents submitted
        </p>
      </div>

      {/* Urgent / Not Uploaded */}
      {urgentDocs.length > 0 && (
        <div>
          <h2 className="text-sm font-medium text-destructive mb-3 uppercase tracking-wide flex items-center gap-2">
            <AlertTriangle className="h-4 w-4" />
            Documents Required ({urgentDocs.length})
          </h2>
          <div className="space-y-3">
            {urgentDocs.map((doc) => {
              const realIndex = docs.findIndex((d) => d.name === doc.name && d.status === doc.status);
              const isExpired = doc.status === "Expired";
              return (
                <Card key={doc.name} className="bg-destructive/5 border-destructive/30">
                  <CardContent className="p-4 space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3 min-w-0">
                        <span className="text-lg shrink-0">🔴</span>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold">{doc.name}</p>
                          {isExpired && doc.expiryDate && (
                            <p className="text-xs text-destructive mt-0.5">
                              Expired on {doc.expiryDate} — please re-upload
                            </p>
                          )}
                          {!isExpired && (
                            <p className="text-xs text-muted-foreground mt-0.5">
                              ⚠️ Required — upload as soon as possible
                            </p>
                          )}
                        </div>
                      </div>
                      <StatusBadge
                        variant="danger"
                        label={isExpired ? "Expired" : "Required"}
                        className="shrink-0"
                      />
                    </div>
                    <DocumentUploader
                      documentName={doc.name}
                      onUpload={(file) => handleUpload(realIndex, file)}
                    />
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      )}

      {/* Pending review (Uploaded) */}
      {uploaded.length > 0 && (
        <div>
          <h2 className="text-sm font-medium text-muted-foreground mb-3 uppercase tracking-wide flex items-center gap-2">
            <Clock className="h-4 w-4" />
            Pending Review ({uploaded.length})
          </h2>
          <div className="space-y-2">
            {uploaded.map((doc) => (
              <Card key={doc.name} className="bg-info/5 border-info/20">
                <CardContent className="p-4">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="text-lg shrink-0">🟡</span>
                      <div className="min-w-0">
                        <p className="text-sm font-medium">{doc.name}</p>
                        {doc.uploadDate && (
                          <p className="text-xs text-muted-foreground">
                            Uploaded: {doc.uploadDate}
                          </p>
                        )}
                        <p className="text-xs text-muted-foreground">
                          Pending admin review — you'll be notified once verified
                        </p>
                      </div>
                    </div>
                    <StatusBadge variant="info" label="Uploaded" className="shrink-0" />
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* Verified / Approved */}
      {verified.length > 0 && (
        <div>
          <h2 className="text-sm font-medium text-muted-foreground mb-3 uppercase tracking-wide flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-success" />
            Approved Documents ({verified.length})
          </h2>
          <div className="space-y-2">
            {verified.map((doc) => (
              <Card key={doc.name} className="bg-success/5 border-success/20">
                <CardContent className="p-4">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="text-lg shrink-0">✅</span>
                      <div className="min-w-0">
                        <p className="text-sm font-medium">{doc.name}</p>
                        {doc.uploadDate && (
                          <p className="text-xs text-muted-foreground">
                            Uploaded: {doc.uploadDate}
                          </p>
                        )}
                        {doc.expiryDate && (
                          <p className={cn(
                            "text-xs",
                            new Date(doc.expiryDate).getTime() - Date.now() < 90 * 86400000
                              ? "text-yellow-600 dark:text-yellow-400"
                              : "text-muted-foreground"
                          )}>
                            Expires: {doc.expiryDate}
                          </p>
                        )}
                      </div>
                    </div>
                    <StatusBadge variant="success" label="Verified" className="shrink-0" />
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* Empty state */}
      {docs.length === 0 && (
        <Card className="bg-card border-border">
          <CardContent className="py-12 text-center text-muted-foreground">
            <Upload className="h-8 w-8 mx-auto mb-2 opacity-50" />
            <p>No documents listed yet. Your administrator will add required documents.</p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
