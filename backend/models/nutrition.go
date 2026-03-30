package models

type FoodItem struct {
	Name               string  `json:"name"`
	PortionGrams       float64 `json:"portion_grams"`
	PortionDescription string  `json:"portion_description"`
}

type NutritionTotals struct {
	Calories       float64 `json:"calories"`
	ProteinG       float64 `json:"protein_g"`
	CarbohydratesG float64 `json:"carbohydrates_g"`
	FatG           float64 `json:"fat_g"`
	FiberG         float64 `json:"fiber_g"`
	SugarG         float64 `json:"sugar_g"`
	SodiumMg       float64 `json:"sodium_mg"`
}

type FoodAnalysisResult struct {
	FoodName       string          `json:"food_name"`
	CuisineType    string          `json:"cuisine_type"`
	Items          []FoodItem      `json:"items"`
	NutritionTotal NutritionTotals `json:"nutrition_total"`
	Confidence     string          `json:"confidence"`
	Notes          string          `json:"notes"`
}

type LabelNutrition struct {
	Calories       float64  `json:"calories"`
	ProteinG       float64  `json:"protein_g"`
	CarbohydratesG float64  `json:"carbohydrates_g"`
	FatG           float64  `json:"fat_g"`
	SaturatedFatG  *float64 `json:"saturated_fat_g"`
	TransFatG      *float64 `json:"trans_fat_g"`
	FiberG         *float64 `json:"fiber_g"`
	SugarG         *float64 `json:"sugar_g"`
	SodiumMg       *float64 `json:"sodium_mg"`
}

type LabelAnalysisResult struct {
	ProductName          string         `json:"product_name"`
	ServingSize          string         `json:"serving_size"`
	ServingsPerContainer *float64       `json:"servings_per_container"`
	NutritionPerServing  LabelNutrition `json:"nutrition_per_serving"`
	Confidence           string         `json:"confidence"`
	Notes                string         `json:"notes"`
}

type AnalyzeRequest struct {
	ImageBase64 string `json:"image_base64" binding:"required"`
	MediaType   string `json:"media_type" binding:"required"`
}
