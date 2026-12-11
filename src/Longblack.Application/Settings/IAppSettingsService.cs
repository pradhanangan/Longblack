namespace Longblack.Application.Settings;

public record AppSettingsDto(
    decimal GstRate,
    int LowStockThreshold,
    string CompanyName,
    string CompanyAddress,
    DateTimeOffset UpdatedAt,
    string UpdatedBy);

public record CompanyDetailsDto(string Name, string Address);

public interface IAppSettingsService
{
    Task<AppSettingsDto> GetAsync(CancellationToken ct = default);

    // GST rate as a fraction (0.15 = 15%); 0 to 1 inclusive, at most 4 decimal places.
    Task<decimal> GetGstRateAsync(CancellationToken ct = default);

    Task<AppSettingsDto> UpdateGstRateAsync(decimal gstRate, string updatedBy, CancellationToken ct = default);

    Task<int> GetLowStockThresholdAsync(CancellationToken ct = default);

    // Must be zero or more.
    Task<AppSettingsDto> UpdateLowStockThresholdAsync(int threshold, string updatedBy, CancellationToken ct = default);

    Task<CompanyDetailsDto> GetCompanyDetailsAsync(CancellationToken ct = default);

    // Name is required; address may be multi-line.
    Task<AppSettingsDto> UpdateCompanyDetailsAsync(string name, string address, string updatedBy, CancellationToken ct = default);
}
