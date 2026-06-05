import { useMemo } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Spinner } from "@/components/ui/spinner";
import { Clock, Activity, Heart, ChevronRight, Trash2 } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { useLocation } from "wouter";
import { toast } from "sonner";
import { format } from "date-fns";

export default function History() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const { data: consultations, isLoading } = trpc.consultation.getHistory.useQuery(
    undefined,
    { enabled: !!user }
  );

  const grouped = useMemo(() => {
    if (!consultations) return { symptomChecks: [], treatmentPlans: [] };

    return {
      symptomChecks: consultations.filter((c) => c.type === "symptom_check"),
      treatmentPlans: consultations.filter((c) => c.type === "treatment_plan"),
    };
  }, [consultations]);

  const handleViewConsultation = (id: number) => {
    setLocation(`/consultation/${id}`);
  };

  if (!user) {
    return (
      <div className="flex-col-center min-h-screen">
        <p className="text-muted-foreground">Please log in to view your history</p>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="flex-col-center min-h-screen gap-3">
        <Spinner className="w-8 h-8" />
        <p className="text-muted-foreground">Loading your consultation history...</p>
      </div>
    );
  }

  const isEmpty = !consultations || consultations.length === 0;

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Header */}
      <div className="space-y-2">
        <div className="flex items-center gap-3">
          <Clock className="w-8 h-8 text-primary" />
          <h1 className="text-3xl font-bold">Consultation History</h1>
        </div>
        <p className="text-muted-foreground">
          Review your past symptom checks and treatment plans.
        </p>
      </div>

      {isEmpty ? (
        <Card className="p-12 flex-col-center gap-4">
          <Clock className="w-12 h-12 text-muted-foreground/50" />
          <div className="text-center space-y-2">
            <p className="font-semibold text-lg">No consultations yet</p>
            <p className="text-sm text-muted-foreground">
              Start by creating a symptom check or treatment plan to build your history.
            </p>
          </div>
          <div className="flex gap-2 mt-4">
            <Button
              onClick={() => setLocation("/symptom-checker")}
              variant="secondary"
            >
              Symptom Checker
            </Button>
            <Button
              onClick={() => setLocation("/treatment-planner")}
              variant="secondary"
            >
              Treatment Planner
            </Button>
          </div>
        </Card>
      ) : (
        <>
          {/* Symptom Checks */}
          {grouped.symptomChecks.length > 0 && (
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <Activity className="w-5 h-5 text-primary" />
                <h2 className="text-xl font-semibold">
                  Symptom Checks ({grouped.symptomChecks.length})
                </h2>
              </div>

              <div className="space-y-3">
                {grouped.symptomChecks.map((consultation) => (
                  <Card
                    key={consultation.id}
                    className="p-4 hover:shadow-md transition-shadow cursor-pointer group"
                    onClick={() => handleViewConsultation(consultation.id)}
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-2">
                          <h3 className="font-semibold truncate">{consultation.title}</h3>
                          <Badge variant="secondary" className="flex-shrink-0">
                            {consultation.severity}
                          </Badge>
                        </div>

                        {consultation.description && (
                          <p className="text-sm text-muted-foreground line-clamp-1">
                            {consultation.description}
                          </p>
                        )}

                        {consultation.specialistRecommendation && (
                          <p className="text-xs text-primary mt-2">
                            <strong>Specialist:</strong> {consultation.specialistRecommendation}
                          </p>
                        )}

                        <p className="text-xs text-muted-foreground mt-2">
                          {format(new Date(consultation.createdAt), "PPP p")}
                        </p>
                      </div>

                      <ChevronRight className="w-5 h-5 text-muted-foreground group-hover:text-primary transition-colors flex-shrink-0 mt-1" />
                    </div>
                  </Card>
                ))}
              </div>
            </div>
          )}

          {/* Treatment Plans */}
          {grouped.treatmentPlans.length > 0 && (
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <Heart className="w-5 h-5 text-primary" />
                <h2 className="text-xl font-semibold">
                  Treatment Plans ({grouped.treatmentPlans.length})
                </h2>
              </div>

              <div className="space-y-3">
                {grouped.treatmentPlans.map((consultation) => (
                  <Card
                    key={consultation.id}
                    className="p-4 hover:shadow-md transition-shadow cursor-pointer group"
                    onClick={() => handleViewConsultation(consultation.id)}
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1 min-w-0">
                        <h3 className="font-semibold truncate mb-2">{consultation.title}</h3>

                        {consultation.description && (
                          <p className="text-sm text-muted-foreground line-clamp-1">
                            {consultation.description}
                          </p>
                        )}

                        {consultation.patientName && (
                          <p className="text-xs text-muted-foreground mt-2">
                            <strong>Patient:</strong> {consultation.patientName}, Age{" "}
                            {consultation.patientAge}
                          </p>
                        )}

                        <p className="text-xs text-muted-foreground mt-2">
                          {format(new Date(consultation.createdAt), "PPP p")}
                        </p>
                      </div>

                      <ChevronRight className="w-5 h-5 text-muted-foreground group-hover:text-primary transition-colors flex-shrink-0 mt-1" />
                    </div>
                  </Card>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
