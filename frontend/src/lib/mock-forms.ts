import type { CustomForm, FormRecord } from "../types/form";

export const MOCK_FORMS: CustomForm[] = [
  {
    id: "form-001",
    title: "trtrtrt",
    description: "",
    tags: ["New tag"],
    labels: {
      singular: "record",
      plural: "records",
    },
    assignQrCode: false,
    showInMainMenu: false,
    sections: [
      {
        id: "sec-1",
        title: "Section 1",
        fields: [
          { id: "f-1", type: "Projects", label: "p1", required: false },
          { id: "f-2", type: "Date", label: "Training Date", required: true },
          { id: "f-3", type: "Number", label: "Number Trainee", required: false },
          { id: "f-4", type: "Latitude/longitude", label: "Place", required: false },
        ]
      }
    ]
  }
];

export const MOCK_FORM_RECORDS: FormRecord[] = [
  {
    id: "rec-1",
    formId: "form-001",
    data: {
      "p1": "p1",
      "Training Date": "2026-04-05",
      "Number Trainee": 8,
      "Place": "9, 37",
    },
    createdAt: new Date(Date.now() - 60000).toISOString(), // 1 minute ago
    updatedAt: new Date(Date.now() - 6 * 60 * 60 * 1000).toISOString(), // 6 hours ago
    updatedBy: "Wondwosen Gizachew"
  },
  {
    id: "rec-2",
    formId: "form-001",
    data: {
      "p1": "Test - Test",
      "Training Date": "2026-04-05",
      "Number Trainee": 76,
      "Place": "8, 34",
    },
    createdAt: new Date(Date.now() - 60000).toISOString(), // 1 minute ago
    updatedAt: new Date(Date.now() - 6 * 60 * 60 * 1000).toISOString(), // 6 hours ago
    updatedBy: "Wondwosen Gizachew"
  },
  {
    id: "rec-3",
    formId: "form-001",
    data: {
      "p1": "Test - Test",
      "Training Date": "2026-04-05",
      "Number Trainee": 7,
      "Place": "9, 23",
    },
    createdAt: new Date(Date.now() - 33000).toISOString(), // 33 seconds ago
    updatedAt: new Date(Date.now() - 6 * 60 * 60 * 1000).toISOString(), // 6 hours ago
    updatedBy: "Anonymous"
  }
];
