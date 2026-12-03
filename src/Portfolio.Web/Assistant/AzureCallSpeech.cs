using System.Text;
using System.Xml.Linq;

namespace Portfolio.Web.Assistant;

public sealed class AzureCallSpeech(IHttpClientFactory clients, IConfiguration config)
{
    private readonly PortfolioAssistantBudget budget = new();
    private string Region => config["AZURE_SPEECH_REGION"] ?? "";
    private string Key => config["AZURE_SPEECH_KEY"] ?? "";
    private (string Locale, string Name) Voice => config["AzureSpeech:Voice"] switch
    {
        "ar-LB-RamiNeural" => ("ar-LB", "ar-LB-RamiNeural"),
        _ => ("ar-JO", "ar-JO-TaimNeural")
    };
    private int DailyLimit => Math.Clamp(config.GetValue("AzureSpeech:DailyLimit", 0), 0, 1000);
    public bool Enabled => !string.IsNullOrWhiteSpace(Key) && DailyLimit > 0
        && Region.Length is > 0 and <= 32
        && Region.All(c => char.IsAsciiLetterOrDigit(c));

    public async Task<byte[]?> SpeakAsync(string text, CancellationToken cancellationToken)
    {
        if (!Enabled || !budget.TryReserveCall(DailyLimit)) return null;
        XNamespace ssml = "http://www.w3.org/2001/10/synthesis";
        var (locale, voice) = Voice;
        var document = new XElement(ssml + "speak", new XAttribute("version", "1.0"),
            new XAttribute(XNamespace.Xml + "lang", locale),
            new XElement(ssml + "voice", new XAttribute("name", voice), text));
        using var request = new HttpRequestMessage(HttpMethod.Post,
            $"https://{Region}.tts.speech.microsoft.com/cognitiveservices/v1");
        request.Headers.Add("Ocp-Apim-Subscription-Key", Key);
        request.Headers.Add("X-Microsoft-OutputFormat", "audio-24khz-48kbitrate-mono-mp3");
        request.Content = new StringContent(document.ToString(SaveOptions.DisableFormatting), Encoding.UTF8, "application/ssml+xml");
        using var client = clients.CreateClient("azure-call-speech");
        using var response = await client.SendAsync(request, HttpCompletionOption.ResponseHeadersRead, cancellationToken);
        if (!response.IsSuccessStatusCode) return null;
        await response.Content.LoadIntoBufferAsync(512 * 1024, cancellationToken);
        return await response.Content.ReadAsByteArrayAsync(cancellationToken);
    }
}
