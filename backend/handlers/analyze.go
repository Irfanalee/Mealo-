package handlers

import (
	"encoding/json"
	"net/http"
	"strings"

	"github.com/gin-gonic/gin"
	"mealo-backend/claude"
	"mealo-backend/models"
)

const foodPrompt = `You are a nutrition expert specializing in diverse cuisines: Indian, Pakistani, Chinese, Italian, Continental, Middle Eastern, Japanese, Mexican, and other global cuisines.

Analyze this food image carefully. For each dish visible:
- Identify the specific dish name and cooking style (e.g. "Chicken Biryani (Hyderabadi style)" not just "rice")
- Estimate portion weight using visual cues: plate/bowl diameter, food height/density, standard serving norms for that cuisine
- Calculate complete nutrition for the TOTAL visible meal (not per 100g)

Return ONLY valid JSON, no markdown fences, no explanation outside the JSON:
{
  "food_name": "full descriptive name",
  "cuisine_type": "Indian|Pakistani|Chinese|Italian|Continental|etc",
  "items": [
    {
      "name": "specific item name",
      "portion_grams": 250,
      "portion_description": "1 cup / 2 pieces / 1 bowl"
    }
  ],
  "nutrition_total": {
    "calories": 450,
    "protein_g": 25,
    "carbohydrates_g": 45,
    "fat_g": 15,
    "fiber_g": 4,
    "sugar_g": 6,
    "sodium_mg": 800
  },
  "confidence": "high|medium|low",
  "notes": "brief note on estimation assumptions"
}`

const labelPrompt = `Extract all nutrition information from this food packaging or nutrition facts label.

Read the label precisely — do not guess values that are not shown.

Return ONLY valid JSON, no markdown fences, no explanation outside the JSON:
{
  "product_name": "exact product name from label",
  "serving_size": "serving size as printed",
  "servings_per_container": null,
  "nutrition_per_serving": {
    "calories": 200,
    "protein_g": 5,
    "carbohydrates_g": 30,
    "fat_g": 8,
    "saturated_fat_g": 2,
    "trans_fat_g": 0,
    "fiber_g": 2,
    "sugar_g": 10,
    "sodium_mg": 400
  },
  "confidence": "high|medium|low",
  "notes": "any notes about what was visible or unclear on the label"
}`

func extractJSON(text string) string {
	start := strings.Index(text, "{")
	end := strings.LastIndex(text, "}")
	if start == -1 || end == -1 || end < start {
		return text
	}
	return text[start : end+1]
}

func AnalyzeFood(c *gin.Context) {
	var req models.AnalyzeRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	raw, err := claude.AnalyzeImage(req.ImageBase64, req.MediaType, foodPrompt)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	var result models.FoodAnalysisResult
	if err := json.Unmarshal([]byte(extractJSON(raw)), &result); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to parse AI response", "raw": raw})
		return
	}

	c.JSON(http.StatusOK, result)
}

func AnalyzeLabel(c *gin.Context) {
	var req models.AnalyzeRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	raw, err := claude.AnalyzeImage(req.ImageBase64, req.MediaType, labelPrompt)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	var result models.LabelAnalysisResult
	if err := json.Unmarshal([]byte(extractJSON(raw)), &result); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to parse AI response", "raw": raw})
		return
	}

	c.JSON(http.StatusOK, result)
}
