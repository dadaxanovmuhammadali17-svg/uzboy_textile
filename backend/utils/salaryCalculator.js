const { Op } = require("sequelize");
const { Attendance, Salary, SalaryPayment } = require("../models");
const {
  getMonthBounds,
  getSystemSettings,
  parseMonthParam,
} = require("./helpers");

/**
 * Calculates an employee's monthly salary from attendance, settings policy,
 * prior month advance carry-over (so future earned salary offsets advances first),
 * and current month salary payments. Also persists/updates the Salary table record.
 */
const calculateAndSyncEmployeeSalary = async (
  employee,
  monthInput,
  transaction = null
) => {
  const { year, month, monthStr } = parseMonthParam(monthInput);
  const { startDate, endDate } = getMonthBounds(year, month);
  const settings = await getSystemSettings(transaction);

  const workingDays = Number(settings.workingDaysPerMonth) || 26;
  const lateMultiplier =
    settings.lateMultiplier !== undefined ? Number(settings.lateMultiplier) : 1;
  const halfDayRatio =
    settings.halfDayRatio !== undefined ? Number(settings.halfDayRatio) : 0.5;

  const monthlySalary = Number(employee.monthlySalary) || 0;
  const dailySalary = Number((monthlySalary / workingDays).toFixed(2));

  // Fetch all attendance up to endDate for accurate advance carry-over
  const allAttendances = await Attendance.findAll({
    where: {
      employeeId: employee.id,
      date: { [Op.lte]: endDate },
    },
    transaction,
  });

  // Fetch all non-reversed salary payments up to endDate
  const allPayments = await SalaryPayment.findAll({
    where: {
      employeeId: employee.id,
      isReversed: false,
      paymentDate: { [Op.lte]: endDate },
    },
    transaction,
  });

  const computeEarnedFromRecords = (records) => {
    let fullDays = 0;
    let lateDays = 0;
    let halfDays = 0;
    let absentDays = 0;
    let dayOffDays = 0;

    for (const rec of records) {
      if (rec.status === "keldi") fullDays += 1;
      else if (rec.status === "kechikdi") lateDays += 1;
      else if (rec.status === "yarim_kun") halfDays += 1;
      else if (rec.status === "kelmadi") absentDays += 1;
      else if (rec.status === "dam_olish") dayOffDays += 1;
    }

    const effectiveWorkedDays = Number(
      (fullDays + lateDays * lateMultiplier + halfDays * halfDayRatio).toFixed(2)
    );
    const earned = Math.round(effectiveWorkedDays * dailySalary);

    return {
      fullDays,
      lateDays,
      halfDays,
      absentDays,
      dayOffDays,
      effectiveWorkedDays,
      earned,
    };
  };

  const priorAttendances = allAttendances.filter((a) => a.date < startDate);
  const currentAttendances = allAttendances.filter(
    (a) => a.date >= startDate && a.date <= endDate
  );

  const priorPayments = allPayments.filter((p) => p.paymentDate < startDate);
  const currentPayments = allPayments.filter(
    (p) => p.paymentDate >= startDate && p.paymentDate <= endDate
  );

  const priorStats = computeEarnedFromRecords(priorAttendances);
  const priorPaidTotal = priorPayments.reduce((sum, p) => sum + Number(p.amount), 0);
  const priorAdvanceDebt = Math.max(0, priorPaidTotal - priorStats.earned);

  const currentStats = computeEarnedFromRecords(currentAttendances);
  const earnedSalary = currentStats.earned;
  const previouslyPaid = currentPayments.reduce((sum, p) => sum + Number(p.amount), 0);

  // Future earned salary first offsets prior outstanding advances
  const netBalance = earnedSalary - priorAdvanceDebt - previouslyPaid;
  const remainingSalary = Math.max(0, netBalance);
  const advanceAmount = netBalance < 0 ? Math.abs(netBalance) : 0;

  const [salaryRecord] = await Salary.findOrCreate({
    where: {
      employeeId: employee.id,
      year,
      month,
    },
    defaults: {
      employeeId: employee.id,
      year,
      month,
      monthlySalary,
      workingDays,
      dailySalary,
      earnedAmount: earnedSalary,
      paidAmount: previouslyPaid,
      advanceAmount,
      remainingAmount: remainingSalary,
    },
    transaction,
  });

  await salaryRecord.update(
    {
      monthlySalary,
      workingDays,
      dailySalary,
      earnedAmount: earnedSalary,
      paidAmount: previouslyPaid,
      advanceAmount,
      remainingAmount: remainingSalary,
    },
    { transaction }
  );

  return {
    id: salaryRecord.id,
    employeeId: employee.id,
    employeeName: employee.fullName,
    position: employee.position,
    month: monthStr,
    year,
    monthNumber: month,
    monthlySalary,
    workingDays,
    dailySalary,
    workedDays: currentStats.effectiveWorkedDays,
    fullDays: currentStats.fullDays + currentStats.lateDays,
    lateDays: currentStats.lateDays,
    halfDays: currentStats.halfDays,
    absentDays: currentStats.absentDays,
    dayOffDays: currentStats.dayOffDays,
    earnedSalary,
    earnedAmount: earnedSalary,
    priorAdvanceDebt,
    previouslyPaid,
    paidAmount: previouslyPaid,
    advance: advanceAmount,
    advanceAmount,
    remainingSalary,
    remainingAmount: remainingSalary,
  };
};

module.exports = {
  calculateAndSyncEmployeeSalary,
};
