import { useAuth } from "@/context/AuthContext";
import { useData } from "@/context/DataContext";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { GraduationCap, Users, Calendar, Clock } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

export default function TrainingSchool() {
  const { organisation } = useAuth();
  const { candidates, courses, isLoading, error, refetch } = useData();

  const terminology = organisation?.settings?.terminology;
  const courseLabel = terminology?.course ?? "Course";
  const coursePlural = terminology?.coursePlural ?? "Courses";
  const traineeLabel = terminology?.traineePlural ?? "Trainees";

  if (error) {
    return (
      <div className="space-y-4">
        <p className="text-destructive">{error}</p>
        <Button onClick={() => refetch()}>Retry</Button>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div>
          <Skeleton className="h-8 w-48 mb-2" />
          <Skeleton className="h-4 w-72" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <Card key={i} className="bg-card border-border">
              <CardHeader>
                <Skeleton className="h-5 w-32" />
              </CardHeader>
              <CardContent className="space-y-3">
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-full" />
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">{coursePlural}</h1>
        <p className="text-muted-foreground text-sm">
          Manage {courseLabel.toLowerCase()}s, intakes, and progress
        </p>
      </div>

      {courses.length === 0 ? (
        <Card className="bg-card border-border">
          <CardContent className="flex flex-col items-center justify-center py-12 text-center">
            <GraduationCap className="h-12 w-12 text-muted-foreground mb-4" />
            <p className="text-muted-foreground mb-2">
              No {courseLabel.toLowerCase()}s yet.
            </p>
            <Button
              variant="outline"
              className="border-border"
            >
              Add {courseLabel}
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {courses.map((course) => {
            const studentNames = (course.studentIds ?? []).map((sid) => {
              const c = candidates.find((ca) => ca.id === sid);
              return c ? `${c.firstName} ${c.lastName}` : sid;
            });
            const gradNames = (course.graduateIds ?? []).map((sid) => {
              const c = candidates.find((ca) => ca.id === sid);
              return c ? `${c.firstName} ${c.lastName}` : sid;
            });
            const isActive = new Date(course.endDate) > new Date();
            const enrolled = course.enrolled ?? (course.studentIds?.length ?? 0);

            return (
              <Card
                key={course.id}
                className="bg-card border-border shadow-card"
              >
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-base">{course.name}</CardTitle>
                    <Badge
                      variant={isActive ? "default" : "outline"}
                      className={cn(
                        "text-[10px]",
                        isActive && "bg-success text-white border-0"
                      )}
                    >
                      {isActive ? "Active" : "Completed"}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="grid grid-cols-2 gap-3 text-sm">
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <Calendar className="h-3.5 w-3.5 shrink-0" />
                      <span>{course.intakeDate}</span>
                    </div>
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <Clock className="h-3.5 w-3.5 shrink-0" />
                      <span>{course.totalHours}h total</span>
                    </div>
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <Users className="h-3.5 w-3.5 shrink-0" />
                      <span>{enrolled} enrolled</span>
                    </div>
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <GraduationCap className="h-3.5 w-3.5 shrink-0" />
                      <span>{(course.graduateIds ?? []).length} graduated</span>
                    </div>
                  </div>

                  {studentNames.length > 0 && (
                    <div>
                      <p className="text-xs text-muted-foreground mb-1">
                        Current {traineeLabel}
                      </p>
                      <div className="flex flex-wrap gap-1">
                        {studentNames.map((name, i) => (
                          <Badge
                            key={i}
                            variant="outline"
                            className="text-[10px] border-border"
                          >
                            {name}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}
                  {gradNames.length > 0 && (
                    <div>
                      <p className="text-xs text-muted-foreground mb-1">
                        Graduates
                      </p>
                      <div className="flex flex-wrap gap-1">
                        {gradNames.map((name, i) => (
                          <Badge
                            key={i}
                            className="bg-success/20 text-success text-[10px] border-0"
                          >
                            {name}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}

                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full border-border"
                  >
                    View details
                  </Button>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
