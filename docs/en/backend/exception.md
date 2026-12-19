---
title: Exception Handling
---

# Exception Handling

## Overview

Errors occur routinely during request processing — insufficient permissions, unique-key violations, missing required fields, and domain/business rule failures. Leaving these exceptions unhandled creates a poor experience for both frontend developers and end users, so ELADMIN handles them uniformly.

Source code location: `vip.eladmin.common.exception` inside the `eladmin-common` module.

## Exception Wrapper

### Error Response Entity

```java
@Data
class ApiError {
    private Integer status;
    @JsonFormat(pattern = "yyyy-MM-dd HH:mm:ss")
    private LocalDateTime timestamp;
    private String message;

    private ApiError() {
        timestamp = LocalDateTime.now();
    }

    public ApiError(Integer status,String message) {
        this();
        this.status = status;
        this.message = message;
    }
}
```

### Custom Exceptions

#### 1. General Business Exception

`BadRequestException` handles general business and validation errors:

```java
@Getter
public class BadRequestException extends RuntimeException{

    private Integer status = BAD_REQUEST.value();

    public BadRequestException(String msg){
        super(msg);
    }

    public BadRequestException(HttpStatus status,String msg){
        super(msg);
        this.status = status.value();
    }
}
```

#### 2. Entity Exceptions

(1) Entity not found: `EntityNotFoundException`

```java
import org.springframework.util.StringUtils;

/**
 * @author Zheng Jie
 * @date 2018-11-23
 */
public class EntityNotFoundException extends RuntimeException {

    public EntityNotFoundException(Class clazz, String field, String val) {
        super(EntityNotFoundException.generateMessage(clazz.getSimpleName(), field, val));
    }

    public EntityNotFoundException(String message) {
        super(message);
    }

    private static String generateMessage(String entity, String field, String val) {
        return StringUtils.capitalize(entity)
                + " not found (" + field + "=" + val + ")";
    }
}
```

(2) Entity already exists: `EntityExistException`

```java
import org.springframework.util.StringUtils;

/**
 * @author Zheng Jie
 * @date 2018-11-23
 */
public class EntityExistException extends RuntimeException {

    public EntityExistException(Class clazz, String field, String val) {
        super(EntityExistException.generateMessage(clazz.getSimpleName(), field, val));
    }

    public EntityExistException(String message) {
        super(message);
    }

    private static String generateMessage(String entity, String field, String val) {
        return StringUtils.capitalize(entity)
                + " " + field + " (" + val + ") already exists";
    }
}
```

Typical use cases:
- When deleting a user by ID, verify the record exists and throw `EntityNotFoundException` if missing.
- When creating a user with a unique username, check for duplicates and throw `EntityExistException` if it already exists.

### Global Exception Handler

`@RestControllerAdvice` intercepts exceptions thrown across request handlers:

- `@RestControllerAdvice`: Scans all `@RequestMapping` endpoints in the target packages by default.
- `@ExceptionHandler`: Filters which exception types a handler method catches via its `value` attribute.

```java
@RestControllerAdvice
public class GlobalExceptionHandler {

    /**
     * Handle all unexpected exceptions
     * @param e
     * @return
     */
    @ExceptionHandler(Throwable.class)
    public ResponseEntity handleException(Throwable e){
        // Log stack trace
        log.error(ThrowableUtil.getStackTrace(e));
        ApiError apiError = new ApiError(BAD_REQUEST.value(),e.getMessage());
        return buildResponseEntity(apiError);
    }
    /**
     * Handle custom exceptions
     * @param e
     * @return
     */
	@ExceptionHandler(value = BadRequestException.class)
	public ResponseEntity<ApiError> badRequestException(BadRequestException e) {
        // Log stack trace
        log.error(ThrowableUtil.getStackTrace(e));
        ApiError apiError = new ApiError(e.getStatus(),e.getMessage());
        return buildResponseEntity(apiError);
	}

    /**
     * Handle EntityExistException
     * @param e
     * @return
     */
    @ExceptionHandler(value = EntityExistException.class)
    public ResponseEntity<ApiError> entityExistException(EntityExistException e) {
        // Log stack trace
        log.error(ThrowableUtil.getStackTrace(e));
        ApiError apiError = new ApiError(BAD_REQUEST.value(),e.getMessage());
        return buildResponseEntity(apiError);
    }

    /**
     * Handle EntityNotFoundException
     * @param e
     * @return
     */
    @ExceptionHandler(value = EntityNotFoundException.class)
    public ResponseEntity<ApiError> entityNotFoundException(EntityNotFoundException e) {
        // Log stack trace
        log.error(ThrowableUtil.getStackTrace(e));
        ApiError apiError = new ApiError(NOT_FOUND.value(),e.getMessage());
        return buildResponseEntity(apiError);
    }
    /**
     * Build unified response
     * @param apiError
     * @return
     */
    private ResponseEntity<ApiError> buildResponseEntity(ApiError apiError) {
        return new ResponseEntity(apiError, HttpStatus.valueOf(apiError.getStatus()));
    }
}
```

## Usage

```java
// General exception
throw new BadRequestException("An error occurred");
// General exception with a custom HTTP status
throw new BadRequestException(HttpStatus.CONFLICT, "Record already exists");
// Entity-exists exception (passing a clear message directly is recommended)
throw new EntityExistException("Email [elunez@qq.com] already exists");
// Entity-not-found exception (passing a clear message directly is recommended)
throw new EntityNotFoundException("User [test] does not exist");
```
