export type RubricItemId =
  | "science_research_question_purpose"
  | "science_research_question_contribution"
  | "science_research_question_testable"
  | "science_design_plan"
  | "science_design_variables_controls"
  | "science_execution_systematic_collection"
  | "science_execution_reproducibility"
  | "science_execution_math_stats"
  | "science_execution_sufficient_data"
  | "science_creativity_originality"
  | "science_creativity_impact"
  | "eng_problem_need_description"
  | "eng_problem_criteria_definition"
  | "eng_problem_constraints_explained"
  | "eng_design_alternatives"
  | "eng_design_solution_identified"
  | "eng_design_prototype_developed"
  | "eng_execution_prototype_design"
  | "eng_execution_testing_trials"
  | "eng_execution_skill_completeness"
  | "eng_creativity_originality"
  | "eng_creativity_impact";

export type RubricSectionId =
  | "science_research_question"
  | "science_design_methodology"
  | "science_execution"
  | "science_creativity"
  | "eng_research_problem"
  | "eng_design_methodology"
  | "eng_execution"
  | "eng_creativity";

export type ProjectType = "SCIENCE" | "ENGINEERING";

export interface RubricItem {
  id: RubricItemId;
  label: string;
  maxPoints: number;
}

export interface RubricSection {
  id: RubricSectionId;
  label: string;
  maxPoints: number;
  items: RubricItem[];
}

export interface RubricDefinition {
  id: string;
  type: ProjectType;
  label: string;
  sections: RubricSection[];
}

export const scienceRubric: RubricDefinition = {
  id: "science_default",
  type: "SCIENCE",
  label: "Science Project Rubric",
  sections: [
    {
      id: "science_research_question",
      label: "I. Research Question",
      maxPoints: 10,
      items: [
        {
          id: "science_research_question_purpose",
          label: "Clear and focused purpose",
          maxPoints: 4,
        },
        {
          id: "science_research_question_contribution",
          label: "Identifies contribution to field of study",
          maxPoints: 3,
        },
        {
          id: "science_research_question_testable",
          label: "Testable using scientific methods",
          maxPoints: 3,
        },
      ],
    },
    {
      id: "science_design_methodology",
      label: "II. Design and Methodology",
      maxPoints: 15,
      items: [
        {
          id: "science_design_plan",
          label: "Well designed plan and data collection methods",
          maxPoints: 8,
        },
        {
          id: "science_design_variables_controls",
          label: "Variables and controls defined, appropriate and complete",
          maxPoints: 7,
        },
      ],
    },
    {
      id: "science_execution",
      label: "III. Execution: Data Collection, Analysis and Interpretation",
      maxPoints: 20,
      items: [
        {
          id: "science_execution_systematic_collection",
          label: "Systematic data collection and analysis",
          maxPoints: 5,
        },
        {
          id: "science_execution_reproducibility",
          label: "Reproducibility of results",
          maxPoints: 5,
        },
        {
          id: "science_execution_math_stats",
          label: "Appropriate application of mathematical and statistical methods",
          maxPoints: 5,
        },
        {
          id: "science_execution_sufficient_data",
          label: "Sufficient data collected to support interpretation and conclusions",
          maxPoints: 5,
        },
      ],
    },
    {
      id: "science_creativity",
      label: "IV. Creativity & Potential Impact",
      maxPoints: 20,
      items: [
        {
          id: "science_creativity_originality",
          label:
            "Project demonstrates significant creativity in one or more criteria above",
          maxPoints: 10,
        },
        {
          id: "science_creativity_impact",
          label:
            "Project has impact or potential impact in its field and/or in technology, economy, environment or society",
          maxPoints: 10,
        },
      ],
    },
  ],
};

export const engineeringRubric: RubricDefinition = {
  id: "engineering_default",
  type: "ENGINEERING",
  label: "Engineering Project Rubric",
  sections: [
    {
      id: "eng_research_problem",
      label: "I. Research Problem",
      maxPoints: 10,
      items: [
        {
          id: "eng_problem_need_description",
          label: "Description of a practical need or problem to be solved",
          maxPoints: 4,
        },
        {
          id: "eng_problem_criteria_definition",
          label: "Definition of criteria for proposed solution",
          maxPoints: 3,
        },
        {
          id: "eng_problem_constraints_explained",
          label: "Explanation of constraints",
          maxPoints: 3,
        },
      ],
    },
    {
      id: "eng_design_methodology",
      label: "II. Design and Methodology",
      maxPoints: 15,
      items: [
        {
          id: "eng_design_alternatives",
          label:
            "Exploration of alternatives to answer the need or problem",
          maxPoints: 5,
        },
        {
          id: "eng_design_solution_identified",
          label: "Identification of a solution",
          maxPoints: 5,
        },
        {
          id: "eng_design_prototype_developed",
          label: "Development of a prototype/model",
          maxPoints: 5,
        },
      ],
    },
    {
      id: "eng_execution",
      label: "III. Execution: Construction and Testing",
      maxPoints: 20,
      items: [
        {
          id: "eng_execution_prototype_design",
          label: "Prototype demonstrates intended design",
          maxPoints: 7,
        },
        {
          id: "eng_execution_testing_trials",
          label: "Prototype has been tested in multiple conditions/trials",
          maxPoints: 7,
        },
        {
          id: "eng_execution_skill_completeness",
          label: "Prototype demonstrates engineering skill and completeness",
          maxPoints: 6,
        },
      ],
    },
    {
      id: "eng_creativity",
      label: "IV. Creativity & Potential Impact",
      maxPoints: 20,
      items: [
        {
          id: "eng_creativity_originality",
          label:
            "Project demonstrates significant creativity in one or more criteria above",
          maxPoints: 10,
        },
        {
          id: "eng_creativity_impact",
          label:
            "Project has impact or potential impact in its field and/or in technology, economy, environment or society",
          maxPoints: 10,
        },
      ],
    },
  ],
};

export function getRubricForProjectType(
  projectType: ProjectType,
): RubricDefinition {
  return projectType === "SCIENCE" ? scienceRubric : engineeringRubric;
}

