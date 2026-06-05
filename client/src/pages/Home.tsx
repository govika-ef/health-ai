import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Activity, Heart, Clock, MessageCircle, Shield, Zap } from "lucide-react";
import { getLoginUrl } from "@/const";
import { useLocation } from "wouter";
import MedicalDisclaimer from "@/components/MedicalDisclaimer";

export default function Home() {
  const { user, isAuthenticated } = useAuth();
  const [, setLocation] = useLocation();

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-background to-background/95">
        {/* Navigation */}
        <nav className="border-b border-border/40 backdrop-blur-sm sticky top-0 z-50">
          <div className="container flex items-center justify-between h-16">
            <div className="flex items-center gap-2">
              <Heart className="w-6 h-6 text-primary" />
              <span className="text-xl font-bold">Health AI</span>
            </div>
            <Button asChild>
              <a href={getLoginUrl()}>Sign In</a>
            </Button>
          </div>
        </nav>

        {/* Hero Section */}
        <section className="container py-20 md:py-32 space-y-8">
          <div className="space-y-6 max-w-2xl">
            <h1 className="text-5xl md:text-6xl font-bold text-balance">
              Your Personal Health AI Assistant
            </h1>
            <p className="text-xl text-muted-foreground text-balance">
              Get instant symptom analysis, personalized treatment plans, and expert guidance—all powered by advanced AI. Your health companion, available 24/7.
            </p>
            <div className="flex gap-3 flex-wrap">
              <Button size="lg" asChild>
                <a href={getLoginUrl()}>Get Started</a>
              </Button>
              <Button size="lg" variant="outline">
                Learn More
              </Button>
            </div>
          </div>

          {/* Medical Disclaimer */}
          <MedicalDisclaimer variant="banner" />
        </section>

        {/* Features Section */}
        <section className="container py-20 space-y-12">
          <div className="text-center space-y-4">
            <h2 className="text-4xl font-bold">Powerful Features</h2>
            <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
              Comprehensive health analysis tools designed for your wellbeing
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {/* Feature 1 */}
            <Card className="p-6 space-y-4 hover:shadow-lg transition-shadow">
              <Activity className="w-8 h-8 text-primary" />
              <h3 className="text-xl font-semibold">Symptom Checker</h3>
              <p className="text-muted-foreground">
                Enter your symptoms and receive AI-powered analysis of possible conditions with specialist recommendations.
              </p>
            </Card>

            {/* Feature 2 */}
            <Card className="p-6 space-y-4 hover:shadow-lg transition-shadow">
              <Heart className="w-8 h-8 text-primary" />
              <h3 className="text-xl font-semibold">Treatment Plans</h3>
              <p className="text-muted-foreground">
                Get personalized treatment plans with step-by-step guidance, medication suggestions, and lifestyle advice.
              </p>
            </Card>

            {/* Feature 3 */}
            <Card className="p-6 space-y-4 hover:shadow-lg transition-shadow">
              <MessageCircle className="w-8 h-8 text-primary" />
              <h3 className="text-xl font-semibold">AI Chat Support</h3>
              <p className="text-muted-foreground">
                Ask follow-up questions and get detailed explanations about your health concerns from our AI assistant.
              </p>
            </Card>

            {/* Feature 4 */}
            <Card className="p-6 space-y-4 hover:shadow-lg transition-shadow">
              <Clock className="w-8 h-8 text-primary" />
              <h3 className="text-xl font-semibold">Consultation History</h3>
              <p className="text-muted-foreground">
                Keep track of all your consultations and review past analyses anytime you need them.
              </p>
            </Card>

            {/* Feature 5 */}
            <Card className="p-6 space-y-4 hover:shadow-lg transition-shadow">
              <Zap className="w-8 h-8 text-primary" />
              <h3 className="text-xl font-semibold">Instant Results</h3>
              <p className="text-muted-foreground">
                Get comprehensive health insights in seconds with our advanced AI analysis engine.
              </p>
            </Card>

            {/* Feature 6 */}
            <Card className="p-6 space-y-4 hover:shadow-lg transition-shadow">
              <Shield className="w-8 h-8 text-primary" />
              <h3 className="text-xl font-semibold">Medical Guidance</h3>
              <p className="text-muted-foreground">
                Receive clear recommendations on when to seek professional medical care and which specialists to consult.
              </p>
            </Card>
          </div>
        </section>

        {/* CTA Section */}
        <section className="container py-20 space-y-8">
          <div className="bg-gradient-to-r from-primary/10 to-secondary/10 rounded-2xl p-12 text-center space-y-6">
            <h2 className="text-3xl md:text-4xl font-bold">Ready to Take Control of Your Health?</h2>
            <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
              Sign in now to access your personal health AI assistant and get started with symptom analysis or treatment planning.
            </p>
            <Button size="lg" asChild>
              <a href={getLoginUrl()}>Sign In to Get Started</a>
            </Button>
          </div>
        </section>

        {/* Footer */}
        <footer className="border-t border-border/40 py-8 mt-20">
          <div className="container text-center text-sm text-muted-foreground space-y-4">
            <p>© 2026 Health AI Assistant. All rights reserved.</p>
            <MedicalDisclaimer variant="inline" />
          </div>
        </footer>
      </div>
    );
  }

  // Authenticated view
  return (
    <div className="min-h-screen bg-gradient-to-br from-background to-background/95">
      {/* Navigation */}
      <nav className="border-b border-border/40 backdrop-blur-sm sticky top-0 z-50">
        <div className="container flex items-center justify-between h-16">
          <div className="flex items-center gap-2">
            <Heart className="w-6 h-6 text-primary" />
            <span className="text-xl font-bold">Health AI</span>
          </div>
          <div className="text-sm text-muted-foreground">
            Welcome, {user?.name || "User"}
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <section className="container py-16 space-y-12">
        <div className="space-y-4">
          <h1 className="text-4xl font-bold">Welcome to Your Health Assistant</h1>
          <p className="text-lg text-muted-foreground">
            Choose an option below to get started with your health analysis.
          </p>
        </div>

        {/* Quick Actions */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Symptom Checker Card */}
          <Card
            className="p-8 space-y-6 cursor-pointer hover:shadow-lg transition-all hover:-translate-y-1"
            onClick={() => setLocation("/symptom-checker")}
          >
            <Activity className="w-10 h-10 text-primary" />
            <div className="space-y-2">
              <h2 className="text-2xl font-bold">Symptom Checker</h2>
              <p className="text-muted-foreground">
                Analyze your symptoms and get AI-powered insights about possible conditions and specialist recommendations.
              </p>
            </div>
            <Button className="w-full">Start Checking Symptoms</Button>
          </Card>

          {/* Treatment Planner Card */}
          <Card
            className="p-8 space-y-6 cursor-pointer hover:shadow-lg transition-all hover:-translate-y-1"
            onClick={() => setLocation("/treatment-planner")}
          >
            <Heart className="w-10 h-10 text-primary" />
            <div className="space-y-2">
              <h2 className="text-2xl font-bold">Treatment Planner</h2>
              <p className="text-muted-foreground">
                Get a personalized treatment plan with step-by-step guidance, medications, and lifestyle recommendations.
              </p>
            </div>
            <Button className="w-full">Create Treatment Plan</Button>
          </Card>
        </div>

        {/* History Card */}
        <Card
          className="p-8 space-y-6 cursor-pointer hover:shadow-lg transition-all hover:-translate-y-1"
          onClick={() => setLocation("/history")}
        >
          <Clock className="w-10 h-10 text-primary" />
          <div className="space-y-2">
            <h2 className="text-2xl font-bold">View Consultation History</h2>
            <p className="text-muted-foreground">
              Review all your past symptom checks and treatment plans in one place.
            </p>
          </div>
          <Button variant="outline" className="w-full">View History</Button>
        </Card>

        {/* Medical Disclaimer */}
        <MedicalDisclaimer variant="banner" />
      </section>
    </div>
  );
}
