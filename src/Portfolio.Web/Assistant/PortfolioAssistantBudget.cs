namespace Portfolio.Web.Assistant;

public sealed class PortfolioAssistantBudget
{
    private readonly object budgetLock = new();
    private DateOnly budgetDay;
    private int callsToday;

    public bool TryReserveCall(int limit)
    {
        lock (budgetLock)
        {
            var today = DateOnly.FromDateTime(DateTime.UtcNow);
            if (budgetDay != today)
            {
                budgetDay = today;
                callsToday = 0;
            }
            if (callsToday >= limit) return false;
            callsToday++;
            return true;
        }
    }
}
