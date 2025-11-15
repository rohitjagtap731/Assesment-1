using Microsoft.AspNetCore.Mvc;
using System;

namespace AvalphaTechnologies.CommissionCalculator.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class CommissionController : ControllerBase
    {
        [HttpPost("calculate")]
        [ProducesResponseType(typeof(CommissionCalculationResponse), 200)]
        [ProducesResponseType(400)]
        [ProducesResponseType(500)]
        public IActionResult Calculate([FromBody] CommissionCalculationRequest request)
        {
            if (request is null)
                return BadRequest(new { message = "Request body is required." });

            if (request.LocalSalesCount < 0 || request.ForeignSalesCount < 0 || request.AverageSaleAmount < 0)
            {
                return BadRequest(new { message = "Inputs must be non-negative." });
            }

            const int MAX_SALES_COUNT = 1_000_000;
            const decimal MAX_AVG_AMOUNT = 1_000_000_000m;

            if (request.LocalSalesCount > MAX_SALES_COUNT || request.ForeignSalesCount > MAX_SALES_COUNT)
            {
                return BadRequest(new { message = $"Sales counts must be <= {MAX_SALES_COUNT}." });
            }
            if (request.AverageSaleAmount > MAX_AVG_AMOUNT)
            {
                return BadRequest(new { message = $"AverageSaleAmount must be <= {MAX_AVG_AMOUNT}." });
            }

            try
            {
                var result = CommissionCalculator.Calculate(
                    request.LocalSalesCount,
                    request.ForeignSalesCount,
                    request.AverageSaleAmount);

                return Ok(result);
            }
            catch (Exception ex)
            {
                Console.Error.WriteLine($"Error calculating commission: {ex}");
                return StatusCode(500, new { message = "Internal server error." });
            }
        }
    }

    public class CommissionCalculationRequest
    {
        public int LocalSalesCount { get; set; }
        public int ForeignSalesCount { get; set; }
        public decimal AverageSaleAmount { get; set; }
    }

    public class CommissionCalculationResponse
    {
        public decimal AvalphaTechnologiesCommissionAmount { get; set; }
        public decimal CompetitorCommissionAmount { get; set; }

        public decimal AvalphaLocalAmount { get; set; }
        public decimal AvalphaForeignAmount { get; set; }

        public decimal CompetitorLocalAmount { get; set; }
        public decimal CompetitorForeignAmount { get; set; }
    }

    public static class CommissionCalculator
    {
        private const decimal AVALPHA_LOCAL_PCT = 0.20m;
        private const decimal AVALPHA_FOREIGN_PCT = 0.35m;
        private const decimal COMPETITOR_LOCAL_PCT = 0.02m;
        private const decimal COMPETITOR_FOREIGN_PCT = 0.0755m;

        public static CommissionCalculationResponse Calculate(int localSalesCount, int foreignSalesCount, decimal averageSaleAmount)
        {
            if (localSalesCount < 0 || foreignSalesCount < 0 || averageSaleAmount < 0)
                throw new ArgumentException("Inputs must be non-negative.");

            decimal localBase = localSalesCount * averageSaleAmount;
            decimal foreignBase = foreignSalesCount * averageSaleAmount;

            decimal avalphaLocal = Decimal.Round(localBase * AVALPHA_LOCAL_PCT, 2, MidpointRounding.AwayFromZero);
            decimal avalphaForeign = Decimal.Round(foreignBase * AVALPHA_FOREIGN_PCT, 2, MidpointRounding.AwayFromZero);
            decimal avalphaTotal = avalphaLocal + avalphaForeign;

            decimal compLocal = Decimal.Round(localBase * COMPETITOR_LOCAL_PCT, 2, MidpointRounding.AwayFromZero);
            decimal compForeign = Decimal.Round(foreignBase * COMPETITOR_FOREIGN_PCT, 2, MidpointRounding.AwayFromZero);
            decimal compTotal = compLocal + compForeign;

            return new CommissionCalculationResponse
            {
                AvalphaLocalAmount = avalphaLocal,
                AvalphaForeignAmount = avalphaForeign,
                AvalphaTechnologiesCommissionAmount = avalphaTotal,

                CompetitorLocalAmount = compLocal,
                CompetitorForeignAmount = compForeign,
                CompetitorCommissionAmount = compTotal
            };
        }
    }
}