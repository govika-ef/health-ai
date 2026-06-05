import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card } from "@/components/ui/card";
import { Spinner } from "@/components/ui/spinner";
import { Badge } from "@/components/ui/badge";
import { AlertCircle, Pill, Heart, CheckCircle2 } from "lucide-react";
import MedicalDisclaimer from "@/components/MedicalDisclaimer";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { useLocation } from "wouter";
import { toast } from "sonner";

interface TreatmentPlan {
  overview: string;
  steps: Array<{
    step: number;
    title: string;
    description: string;
    duration?: string;
  }>;
  medications: Array<{
    name: string;
    purpose: string;
    notes?: string;
  }>;
  lifestyle: string[];
  emergencyWarning: string;
  followUp: string;
}

export default function TreatmentPlanner() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const [formData, setFormData] = useState({
    name: "",
    age: "",
    medicalProblem: "",
    existingConditions: "",
    currentMedications: "",
  });
  const [plan, setPlan] = useState<TreatmentPlan | null>(null);
  const [consultationId, setConsultationId] = useState<number | null>(null);

  const generateMutation = trpc.consultation.generateTreatmentPlan.useMutation({
    onSuccess: (data) => {
      setPlan(data.plan);
      setConsultationId(data.consultationId);
      toast.success("Treatment plan generated successfully!");
    },
    onError: (error) => {
      toast.error(error.message || "Failed to generate treatment plan");
    },
  });

  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleGenerate = () => {
    if (!formData.name.trim() || !formData.age || !formData.medicalProblem.trim()) {
      toast.error("Please fill in all required fields");
      return;
    }

    const age = parseInt(formData.age);
    if (isNaN(age) || age < 1 || age > 150) {
      toast.error("Please enter a valid age");
      return;
    }

    generateMutation.mutate({
      name: formData.name,
      age,
      medicalProblem: formData.medicalProblem,
      existingConditions: formData.existingConditions
        ? formData.existingConditions.split(",").map((c) => c.trim())
        : undefined,
      currentMedications: formData.currentMedications
        ? formData.currentMedications.split(",").map((m) => m.trim())
        : undefined,
    });
  };

  const handleContinueChat = () => {
    if (consultationId) {
      setLocation(`/consultation/${consultationId}`);
    }
  };

  if (!user) {
    return (
      <div className="flex-col-center min-h-screen">
        <p className="text-muted-foreground">Please log in to use the treatment planner</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Header */}
      <div className="space-y-2">
        <div className="flex items-center gap-3">
          <Heart className="w-8 h-8 text-primary" />
          <h1 className="text-3xl font-bold">Treatment Planner</h1>
        </div>
        <p className="text-muted-foreground">
          Get a personalized treatment plan based on your medical information.
        </p>
      </div>

      {/* Medical Disclaimer */}
      <MedicalDisclaimer variant="banner" />

      {/* Input Section */}
      {!plan && (
        <Card className="p-6 space-y-6">
          {/* Patient Information */}
          <div className="space-y-4">
            <h3 className="font-semibold text-lg">Patient Information</h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-sm font-semibold">Name *</label>
                <Input
                  name="name"
                  placeholder="Your full name"
                  value={formData.name}
                  onChange={handleInputChange}
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-semibold">Age *</label>
                <Input
                  name="age"
                  type="number"
                  placeholder="Your age"
                  value={formData.age}
                  onChange={handleInputChange}
                  min="1"
                  max="150"
                />
              </div>
            </div>
          </div>

          {/* Medical Problem */}
          <div className="space-y-2">
            <label className="text-sm font-semibold">Medical Problem *</label>
            <Textarea
              name="medicalProblem"
              placeholder="Describe your medical problem or condition..."
              value={formData.medicalProblem}
              onChange={handleInputChange}
              rows={4}
            />
          </div>

          {/* Existing Conditions */}
          <div className="space-y-2">
            <label className="text-sm font-semibold">Existing Conditions (Optional)</label>
            <Textarea
              name="existingConditions"
              placeholder="List any existing conditions, separated by commas (e.g., diabetes, hypertension)"
              value={formData.existingConditions}
              onChange={handleInputChange}
              rows={2}
            />
          </div>

          {/* Current Medications */}
          <div className="space-y-2">
            <label className="text-sm font-semibold">Current Medications (Optional)</label>
            <Textarea
              name="currentMedications"
              placeholder="List any current medications, separated by commas (e.g., aspirin, metformin)"
              value={formData.currentMedications}
              onChange={handleInputChange}
              rows={2}
            />
          </div>

          {/* Generate Button */}
          <Button
            onClick={handleGenerate}
            disabled={generateMutation.isPending}
            className="w-full"
            size="lg"
          >
            {generateMutation.isPending ? (
              <>
                <Spinner className="w-4 h-4 mr-2" />
                Generating Plan...
              </>
            ) : (
              "Generate Treatment Plan"
            )}
          </Button>
        </Card>
      )}

      {/* Results Section */}
      {plan && (
        <div className="space-y-6 animate-in fade-in">
          {/* Overview */}
          <Card className="p-6 space-y-3 bg-gradient-to-br from-primary/5 to-secondary/5">
            <h2 className="text-xl font-semibold">Treatment Overview</h2>
            <p className="text-base leading-relaxed">{plan.overview}</p>
          </Card>

          {/* Emergency Warning */}
          {plan.emergencyWarning && (
            <div className="bg-red-50 dark:bg-red-950 border border-red-200 dark:border-red-800 rounded-lg p-4 flex gap-3">
              <AlertCircle className="w-5 h-5 text-red-600 dark:text-red-400 flex-shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-red-900 dark:text-red-100 text-sm">
                  ⚠️ Emergency Warning
                </p>
                <p className="text-sm text-red-800 dark:text-red-200 mt-1">
                  {plan.emergencyWarning}
                </p>
              </div>
            </div>
          )}

          {/* Treatment Steps */}
          <Card className="p-6 space-y-4">
            <h3 className="font-semibold text-lg flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-primary" />
              Treatment Steps
            </h3>
            <div className="space-y-3">
              {plan.steps.map((step, index) => (
                <div
                  key={index}
                  className="border border-border rounded-lg p-4 space-y-2 hover:shadow-md transition-shadow"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <Badge variant="secondary">Step {step.step}</Badge>
                        <h4 className="font-semibold">{step.title}</h4>
                      </div>
                      <p className="text-sm text-muted-foreground mt-2">{step.description}</p>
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

          {/* Medications */}
          {plan.medications.length > 0 && (
            <Card className="p-6 space-y-4">
              <h3 className="font-semibold text-lg flex items-center gap-2">
                <Pill className="w-5 h-5 text-primary" />
                Suggested Medications
              </h3>
              <div className="space-y-3">
                {plan.medications.map((med, index) => (
                  <div
                    key={index}
                    className="border border-border rounded-lg p-4 space-y-2 bg-blue-50/50 dark:bg-blue-950/20"
                  >
                    <h4 className="font-semibold text-blue-900 dark:text-blue-100">
                      {med.name}
                    </h4>
                    <p className="text-sm text-blue-800 dark:text-blue-200">
                      <strong>Purpose:</strong> {med.purpose}
                    </p>
                    {med.notes && (
                      <p className="text-sm text-blue-700 dark:text-blue-300">
                        <strong>Notes:</strong> {med.notes}
                      </p>
                    )}
                  </div>
                ))}
              </div>
              <div className="bg-yellow-50 dark:bg-yellow-950/20 border border-yellow-200 dark:border-yellow-800 rounded-lg p-3">
                <p className="text-xs text-yellow-800 dark:text-yellow-200">
                  <strong>⚠️ Important:</strong> Always consult with your doctor before starting any new medications. Do not stop existing medications without medical advice.
                </p>
              </div>
            </Card>
          )}

          {/* Lifestyle Changes */}
          {plan.lifestyle.length > 0 && (
            <Card className="p-6 space-y-4">
              <h3 className="font-semibold text-lg">Lifestyle Recommendations</h3>
              <div className="space-y-2">
                {plan.lifestyle.map((recommendation, index) => (
                  <div key={index} className="flex gap-3 items-start">
                    <CheckCircle2 className="w-5 h-5 text-green-600 dark:text-green-400 flex-shrink-0 mt-0.5" />
                    <p className="text-sm">{recommendation}</p>
                  </div>
                ))}
              </div>
            </Card>
          )}

          {/* Follow-up */}
          <Card className="p-6 space-y-3 bg-primary/5 border-primary/20">
            <h3 className="font-semibold">Follow-up Recommendations</h3>
            <p className="text-sm">{plan.followUp}</p>
          </Card>

          {/* Medical Disclaimer - Results */}
          <MedicalDisclaimer variant="prominent" />

          {/* Action Buttons */}
          <div className="flex gap-3 pt-4">
            <Button
              onClick={() => {
                setPlan(null);
                setFormData({
                  name: "",
                  age: "",
                  medicalProblem: "",
                  existingConditions: "",
                  currentMedications: "",
                });
              }}
              variant="outline"
              className="flex-1"
            >
              Create New Plan
            </Button>
            <Button
              onClick={handleContinueChat}
              className="flex-1"
            >
              Ask Questions
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
