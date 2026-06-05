import { useEffect, useState } from "react";
import { useParams, useLocation } from "wouter";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, Activity, Heart } from "lucide-react";
import { AIChatBox } from "@/components/AIChatBox";
import MedicalDisclaimer from "@/components/MedicalDisclaimer";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { toast } from "sonner";


export default function ConsultationDetail() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const params = useParams();
  const consultationId = parseInt(params.id || "0");
  const [showChat, setShowChat] = useState(false);
  const utils = trpc.useUtils();

  const { data: consultation, isLoading: consultationLoading } =
    trpc.consultation.getById.useQuery(
      { id: consultationId },
      { enabled: !!user && consultationId > 0 }
    );

  const { data: messages = [] } = trpc.consultation.getMessages.useQuery(
    { consultationId },
    { enabled: !!user && consultationId > 0 }
  );

  // Refetch messages when consultation changes
  useEffect(() => {
    if (consultationId > 0) {
      utils.consultation.getMessages.invalidate({ consultationId });
    }
  }, [consultationId, utils]);

  const chatMutation = trpc.consultation.chat.useMutation({
    onSuccess: () => {
      // Refetch messages after sending to show new AI response
      utils.consultation.getMessages.invalidate({ consultationId });
    },
    onError: (error) => {
      toast.error(error.message || "Failed to send message");
    },
  });

  if (!user) {
    return (
      <div className="flex-col-center min-h-screen">
        <p className="text-muted-foreground">Please log in to view this consultation</p>
      </div>
    );
  }

  if (consultationLoading) {
    return (
      <div className="flex-col-center min-h-screen gap-3">
        <Spinner className="w-8 h-8" />
        <p className="text-muted-foreground">Loading consultation...</p>
      </div>
    );
  }

  if (!consultation) {
    return (
      <div className="space-y-6 max-w-4xl">
        <Button
          onClick={() => setLocation("/history")}
          variant="ghost"
          className="gap-2"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to History
        </Button>

        <Card className="p-12 flex-col-center gap-4">
          <p className="font-semibold text-lg">Consultation not found</p>
          <Button onClick={() => setLocation("/history")}>Return to History</Button>
        </Card>
      </div>
    );
  }

  const isSymptomCheck = consultation.type === "symptom_check";

  let analysisData = null;
  let planData = null;

  try {
    if (isSymptomCheck && consultation.possibleConditions) {
      analysisData = JSON.parse(consultation.possibleConditions);
    } else if (!isSymptomCheck && consultation.treatmentPlan) {
      planData = JSON.parse(consultation.treatmentPlan);
    }
  } catch (error) {
    console.error("Failed to parse consultation data:", error);
  }

  const getSeverityColor = (severity: string | null) => {
    switch (severity) {
      case "mild":
        return "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200";
      case "moderate":
        return "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200";
      case "severe":
        return "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200";
      default:
        return "";
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Back Button */}
      <Button
        onClick={() => setLocation("/history")}
        variant="ghost"
        className="gap-2"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to History
      </Button>

      {/* Header */}
      <div className="space-y-3">
        <div className="flex items-center gap-3">
          {isSymptomCheck ? (
            <Activity className="w-8 h-8 text-primary" />
          ) : (
            <Heart className="w-8 h-8 text-primary" />
          )}
          <h1 className="text-3xl font-bold">{consultation.title}</h1>
        </div>
        <p className="text-sm text-muted-foreground">
          {new Date(consultation.createdAt).toLocaleString()}
        </p>
      </div>

      {/* Medical Disclaimer */}
      <MedicalDisclaimer variant="banner" />

      {/* Symptom Check Results */}
      {isSymptomCheck && analysisData && (
        <>
          {/* Severity */}
          <Card className="p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-semibold">Assessment Results</h2>
              {consultation.severity && (
                <Badge className={`${getSeverityColor(consultation.severity)} capitalize`}>
                  {consultation.severity} Severity
                </Badge>
              )}
            </div>

            {consultation.severity === "severe" && (
              <div className="bg-red-50 dark:bg-red-950 border border-red-200 dark:border-red-800 rounded-lg p-4">
                <p className="font-semibold text-red-900 dark:text-red-100 text-sm">
                  ⚠️ Seek Immediate Care
                </p>
              </div>
            )}
          </Card>

          {/* Specialist Recommendation */}
          {consultation.specialistRecommendation && (
            <Card className="p-6 space-y-3">
              <h3 className="font-semibold text-lg">Recommended Specialist</h3>
              <div className="bg-primary/10 border border-primary/20 rounded-lg p-4">
                <p className="text-primary font-semibold text-lg">
                  {consultation.specialistRecommendation}
                </p>
              </div>
            </Card>
          )}

          {/* Possible Conditions */}
          {Array.isArray(analysisData) && analysisData.length > 0 && (
            <Card className="p-6 space-y-4">
              <h3 className="font-semibold text-lg">Possible Conditions</h3>
              <div className="space-y-3">
                {analysisData.map((condition: any, index: number) => (
                  <div key={index} className="border border-border rounded-lg p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h4 className="font-semibold">{condition.name}</h4>
                        <p className="text-sm mt-1">{condition.description}</p>
                      </div>
                      <Badge variant="outline" className="capitalize flex-shrink-0">
                        {condition.likelihood}
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          )}
        </>
      )}

      {/* Treatment Plan Results */}
      {!isSymptomCheck && planData && (
        <>
          {/* Overview */}
          <Card className="p-6 space-y-3 bg-gradient-to-br from-primary/5 to-secondary/5">
            <h2 className="text-xl font-semibold">Treatment Overview</h2>
            <p className="text-base leading-relaxed">{planData.overview}</p>
          </Card>

          {/* Treatment Steps */}
          {planData.steps && planData.steps.length > 0 && (
            <Card className="p-6 space-y-4">
              <h3 className="font-semibold text-lg">Treatment Steps</h3>
              <div className="space-y-3">
                {planData.steps.map((step: any, index: number) => (
                  <div key={index} className="border border-border rounded-lg p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <Badge variant="secondary">Step {step.step}</Badge>
                          <h4 className="font-semibold">{step.title}</h4>
                        </div>
                        <p className="text-sm text-muted-foreground mt-2">
                          {step.description}
                        </p>
                        {step.duration && (
                          <p className="text-xs text-muted-foreground mt-2">
                            <strong>Duration:</strong> {step.duration}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          )}

          {/* Medications */}
          {planData.medications && planData.medications.length > 0 && (
            <Card className="p-6 space-y-4">
              <h3 className="font-semibold text-lg">Suggested Medications</h3>
              <div className="space-y-3">
                {planData.medications.map((med: any, index: number) => (
                  <div key={index} className="border border-border rounded-lg p-4">
                    <h4 className="font-semibold">{med.name}</h4>
                    <p className="text-sm mt-2">
                      <strong>Purpose:</strong> {med.purpose}
                    </p>
                    {med.notes && (
                      <p className="text-sm mt-1">
                        <strong>Notes:</strong> {med.notes}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </Card>
          )}

          {/* Lifestyle */}
          {planData.lifestyle && planData.lifestyle.length > 0 && (
            <Card className="p-6 space-y-4">
              <h3 className="font-semibold text-lg">Lifestyle Recommendations</h3>
              <div className="space-y-2">
                {planData.lifestyle.map((rec: string, index: number) => (
                  <div key={index} className="flex gap-3 items-start">
                    <span className="text-primary font-bold flex-shrink-0">✓</span>
                    <p className="text-sm">{rec}</p>
                  </div>
                ))}
              </div>
            </Card>
          )}
        </>
      )}

      {/* Medical Disclaimer */}
      <MedicalDisclaimer variant="inline" />

      {/* Chat Section */}
      <Card className="p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-semibold text-lg">Ask Follow-up Questions</h3>
          <Button
            onClick={() => setShowChat(!showChat)}
            variant="secondary"
            size="sm"
          >
            {showChat ? "Hide" : "Show"} Chat
          </Button>
        </div>

        {showChat && (
          <div className="border-t pt-4">
            <AIChatBox
              messages={messages.map((msg) => ({
                role: msg.role as "user" | "assistant",
                content: msg.content,
              }))}
              onSendMessage={(content: string) => {
                chatMutation.mutate({
                  consultationId,
                  message: content,
                });
              }}
              isLoading={chatMutation.isPending}
              placeholder="Ask a follow-up question about your consultation..."
            />
          </div>
        )}
      </Card>
    </div>
  );
}
