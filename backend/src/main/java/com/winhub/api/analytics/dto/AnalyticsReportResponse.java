package com.winhub.api.analytics.dto;

import java.util.List;

/**
 * Aligned with frontend {@code AdminAnalyticsSnapshot} TypeScript interface (FR-603).
 */
public class AnalyticsReportResponse {

    private int totalBookings;
    private double totalBookingRev;
    private double monthlyRevenue;
    private double monthlyRevenueGrowthPct;
    private int lowStockCount;
    private int outOfStockCount;
    private int activeOccupiedUnits;
    private int totalUnits;
    private List<PeakOccupancyPoint> peakOccupancy;
    private List<MonthlyRevenuePoint> monthlyRevenueSeries;
    private List<ResourceUtilizationPoint> resourceUtilization;
    private List<EventAttendancePoint> eventAttendance;

    public record PeakOccupancyPoint(String hourAr, String hourEn, int occupancy, int todayOccupancy) {
    }

    public record MonthlyRevenuePoint(String monthAr, String monthEn, double subscriptions, double bookings) {
    }

    public record ResourceUtilizationPoint(String key, String nameAr, String nameEn, int count, int pct, String capacity) {
    }

    public record EventAttendancePoint(String nameAr, String nameEn, int registered, int capacity) {
    }

    public AnalyticsReportResponse() {
    }

    public AnalyticsReportResponse(int totalBookings, double totalBookingRev, double monthlyRevenue,
                                   double monthlyRevenueGrowthPct, int lowStockCount, int outOfStockCount,
                                   int activeOccupiedUnits, int totalUnits,
                                   List<PeakOccupancyPoint> peakOccupancy,
                                   List<MonthlyRevenuePoint> monthlyRevenueSeries,
                                   List<ResourceUtilizationPoint> resourceUtilization,
                                   List<EventAttendancePoint> eventAttendance) {
        this.totalBookings = totalBookings;
        this.totalBookingRev = totalBookingRev;
        this.monthlyRevenue = monthlyRevenue;
        this.monthlyRevenueGrowthPct = monthlyRevenueGrowthPct;
        this.lowStockCount = lowStockCount;
        this.outOfStockCount = outOfStockCount;
        this.activeOccupiedUnits = activeOccupiedUnits;
        this.totalUnits = totalUnits;
        this.peakOccupancy = peakOccupancy;
        this.monthlyRevenueSeries = monthlyRevenueSeries;
        this.resourceUtilization = resourceUtilization;
        this.eventAttendance = eventAttendance;
    }

    public int getTotalBookings() {
        return totalBookings;
    }

    public double getTotalBookingRev() {
        return totalBookingRev;
    }

    public double getMonthlyRevenue() {
        return monthlyRevenue;
    }

    public double getMonthlyRevenueGrowthPct() {
        return monthlyRevenueGrowthPct;
    }

    public int getLowStockCount() {
        return lowStockCount;
    }

    public int getOutOfStockCount() {
        return outOfStockCount;
    }

    public int getActiveOccupiedUnits() {
        return activeOccupiedUnits;
    }

    public int getTotalUnits() {
        return totalUnits;
    }

    public List<PeakOccupancyPoint> getPeakOccupancy() {
        return peakOccupancy;
    }

    public List<MonthlyRevenuePoint> getMonthlyRevenueSeries() {
        return monthlyRevenueSeries;
    }

    public List<ResourceUtilizationPoint> getResourceUtilization() {
        return resourceUtilization;
    }

    public List<EventAttendancePoint> getEventAttendance() {
        return eventAttendance;
    }
}
