import { AlertCircle } from "lucide-react";

interface MedicalDisclaimerProps {
  variant?: "banner" | "inline" | "prominent";
  className?: string;
}

export default function MedicalDisclaimer({
  variant = "inline",
  className = "",
}: MedicalDisclaimerProps) {
  if (variant === "banner") {
    return (
      <div className={`medical-alert w-full ${className}`}>
        <div className="medical-alert-title">
          <AlertCircle className="w-5 h-5" />
          Important Medical Disclaimer
        </div>
        <div className="medical-alert-content">
          <p>
            This AI health assistant provides general health information only and is not a substitute for professional medical advice, diagnosis, or treatment. Always consult with a qualified healthcare provider before making any medical decisions. In case of emergency, please call emergency services or visit the nearest hospital immediately.
          </p>
        </div>
      </div>
    );
  }

  if (variant === "prominent") {
    return (
      <div className={`bg-red-50 dark:bg-red-950 border-2 border-red-200 dark:border-red-800 rounded-lg p-6 ${className}`}>
        <div className="flex gap-4">
          <AlertCircle className="w-6 h-6 text-red-600 dark:text-red-400 flex-shrink-0 mt-0.5" />
          <div>
            <h3 className="font-semibold text-red-900 dark:text-red-100 mb-2">
              ⚠️ Critical Medical Disclaimer
            </h3>
            <p className="text-sm text-red-800 dark:text-red-200 leading-relaxed">
              This AI health assistant provides general health information only and is <strong>NOT</strong> a substitute for professional medical advice, diagnosis, or treatment. The information provided should not be used to self-diagnose or self-treat any health condition.
            </p>
            <p className="text-sm text-red-800 dark:text-red-200 leading-relaxed mt-2">
              <strong>Always consult with a qualified healthcare provider</strong> before making any medical decisions, starting new treatments, or stopping existing medications. In case of emergency, please call emergency services or visit the nearest hospital immediately.
            </p>
          </div>
        </div>
      </div>
    );
  }

  // Default inline variant
  return (
    <div className={`bg-yellow-50 dark:bg-yellow-950/30 border border-yellow-200 dark:border-yellow-800 rounded-md p-4 ${className}`}>
      <div className="flex gap-3 items-start">
        <AlertCircle className="w-5 h-5 text-yellow-600 dark:text-yellow-500 flex-shrink-0 mt-0.5" />
        <p className="text-sm text-yellow-800 dark:text-yellow-200">
          <strong>Disclaimer:</strong> This is AI-generated health information. Always consult a real doctor before making medical decisions.
        </p>
      </div>
    </div>
  );
}
