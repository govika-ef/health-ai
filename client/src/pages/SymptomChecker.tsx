import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Spinner } from "@/components/ui/spinner";
import { Badge } from "@/components/ui/badge";
import { AlertCircle, Plus, X, Activity } from "lucide-react";
import MedicalDisclaimer from "@/components/MedicalDisclaimer";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { useLocation } from "wouter";
import { toast } from "sonner";

interface AnalysisResult {
  conditions: Array<{
    name: string;
    description: string;
    likelihood: "high" | "medium" | "low";
  }>;
  severity: "mild" | "moderate" | "severe";
  specialist: string;
  emergencyWarning: string;
}

export default function SymptomChecker() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const [symptoms, setSymptoms] = useState<string[]>([]);
  const [currentInput, setCurrentInput] = useState("");
  const [duration, setDuration] = useState("");
  const [severity, setSeverity] = useState<"mild" | "moderate" | "severe">("moderate");
  const [analysis, setAnalysis] = useState<AnalysisResult | null>(null);
  const [consultationId, setConsultationId] = useState<number | null>(null);

  const analyzeMutation = trpc.consultation.analyzeSymptoms.useMutation({
    onSuccess: (data) => {
      setAnalysis(data.analysis);
      setConsultationId(data.consultationId);
      toast.success("Symptom analysis complete!");
    },
    onError: (error) => {
      toast.error(error.message || "Failed to analyze symptoms");
    },
  });

  const addSymptom = () => {
    if (currentInput.trim() && !symptoms.includes(currentInput.trim())) {
      setSymptoms([...symptoms, currentInput.trim()]);
      setCurrentInput("");
    }
  };

  const removeSymptom = (index: number) => {
    setSymptoms(symptoms.filter((_, i) => i !== index));
  };

  const handleAnalyze = () => {
    if (symptoms.length === 0) {
      toast.error("Please add at least one symptom");
      return;
    }

    analyzeMutation.mutate({
      symptoms,
      duration: duration || undefined,
      severity,
    });
  };

  const handleContinueChat = () => {
    if (consultationId) {
      setLocation(`/consultation/${consultationId}`);
    }
  };

  const getSeverityColor = (sev: string) => {
    switch (sev) {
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

  const getLikelihoodColor = (likelihood: string) => {
    switch (likelihood) {
      case "high":
        return "bg-red-50 dark:bg-red-950 border-red-200 dark:border-red-800";
      case "medium":
        return "bg-yellow-50 dark:bg-yellow-950 border-yellow-200 dark:border-yellow-800";
      case "low":
        return "bg-green-50 dark:bg-green-950 border-green-200 dark:border-green-800";
      default:
        return "";
    }
  };

  if (!user) {
    return (
      <div className="flex-col-center min-h-screen">
        <p className="text-muted-foreground">Please log in to use the symptom checker</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Header */}
      <div className="space-y-2">
        <div className="flex items-center gap-3">
          <Activity className="w-8 h-8 text-primary" />
          <h1 className="text-3xl font-bold">Symptom Checker</h1>
        </div>
        <p className="text-muted-foreground">
          Describe your symptoms to receive an AI-powered analysis and specialist recommendations.
        </p>
      </div>

      {/* Medical Disclaimer */}
      <MedicalDisclaimer variant="banner" />

      {/* Input Section */}
      {!analysis && (
        <Card className="p-6 space-y-6">
          {/* Symptom Input */}
          <div className="space-y-3">
            <label className="text-sm font-semibold">Add Symptoms</label>
            <div className="flex gap-2">
              <Input
                placeholder="e.g., headache, fever, cough..."
                value={currentInput}
                onChange={(e) => setCurrentInput(e.target.value)}
                onKeyPress={(e) => e.key === "Enter" && addSymptom()}
              />
              <Button onClick={addSymptom} size="sm" variant="secondary">
                <Plus className="w-4 h-4" />
              </Button>
            </div>
          </div>

          {/* Symptoms Display */}
          {symptoms.length > 0 && (
            <div className="space-y-2">
              <label className="text-sm font-semibold">Selected Symptoms ({symptoms.length})</label>
              <div className="flex flex-wrap gap-2">
                {symptoms.map((symptom, index) => (
                  <Badge key={index} variant="secondary" className="gap-1 px-3 py-1">
                    {symptom}
                    <button
                      onClick={() => removeSymptom(index)}
                      className="ml-1 hover:opacity-70"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </Badge>
                ))}
              </div>
            </div>
          )}

          {/* Duration */}
          <div className="space-y-3">
            <label className="text-sm font-semibold">Duration (Optional)</label>
            <Input
              placeholder="e.g., 2 days, 1 week..."
              value={duration}
              onChange={(e) => setDuration(e.target.value)}
            />
          </div>

          {/* Severity */}
          <div className="space-y-3">
            <label className="text-sm font-semibold">Symptom Severity</label>
            <div className="grid grid-cols-3 gap-2">
              {(["mild", "moderate", "severe"] as const).map((level) => (
                <button
                  key={level}
                  onClick={() => setSeverity(level)}
                  className={`p-3 rounded-lg border-2 transition-all ${
                    severity === level
                      ? "border-primary bg-primary/10"
                      : "border-border hover:border-primary/50"
                  }`}
                >
                  <div className="capitalize font-medium text-sm">{level}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Analyze Button */}
          <Button
            onClick={handleAnalyze}
            disabled={symptoms.length === 0 || analyzeMutation.isPending}
            className="w-full"
            size="lg"
          >
            {analyzeMutation.isPending ? (
              <>
                <Spinner className="w-4 h-4 mr-2" />
                Analyzing...
              </>
            ) : (
              "Analyze Symptoms"
            )}
          </Button>
        </Card>
      )}

      {/* Results Section */}
      {analysis && (
        <div className="space-y-6 animate-in fade-in">
          {/* Severity Badge */}
          <Card className="p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-semibold">Assessment Results</h2>
              <Badge className={`${getSeverityColor(analysis.severity)} capitalize`}>
                {analysis.severity} Severity
              </Badge>
            </div>

            {/* Emergency Warning */}
            {analysis.severity === "severe" && (
              <div className="bg-red-50 dark:bg-red-950 border border-red-200 dark:border-red-800 rounded-lg p-4 flex gap-3">
                <AlertCircle className="w-5 h-5 text-red-600 dark:text-red-400 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-red-900 dark:text-red-100 text-sm">
                    ⚠️ Seek Immediate Care
                  </p>
                  <p className="text-sm text-red-800 dark:text-red-200 mt-1">
                    {analysis.emergencyWarning}
                  </p>
                </div>
              </div>
            )}
          </Card>

          {/* Specialist Recommendation */}
          <Card className="p-6 space-y-3">
            <h3 className="font-semibold text-lg">Recommended Specialist</h3>
            <div className="bg-primary/10 border border-primary/20 rounded-lg p-4">
              <p className="text-primary font-semibold text-lg">{analysis.specialist}</p>
              <p className="text-sm text-muted-foreground mt-2">
                We recommend consulting with a {analysis.specialist} for proper evaluation and treatment.
              </p>
            </div>
          </Card>

          {/* Possible Conditions */}
          <Card className="p-6 space-y-4">
            <h3 className="font-semibold text-lg">Possible Conditions</h3>
            <div className="space-y-3">
              {analysis.conditions.map((condition, index) => (
                <div
                  key={index}
                  className={`border rounded-lg p-4 space-y-2 ${getLikelihoodColor(condition.likelihood)}`}
                >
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

          {/* Medical Disclaimer - Results */}
          <MedicalDisclaimer variant="prominent" />

          {/* Action Buttons */}
          <div className="flex gap-3 pt-4">
            <Button
              onClick={() => {
                setAnalysis(null);
                setSymptoms([]);
                setCurrentInput("");
                setDuration("");
                setSeverity("moderate");
              }}
              variant="outline"
              className="flex-1"
            >
              New Check
            </Button>
            <Button
              onClick={handleContinueChat}
              className="flex-1"
            >
              Ask Follow-up Questions
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
